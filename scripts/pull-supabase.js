import fs from 'fs';
import path from 'path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');

// Supabase Credentials (can be passed via CLI args, env vars, or default)
const SUPABASE_URL = process.env.SUPABASE_URL || process.argv[2] || 'https://ujckpiblkskqshoakany.supabase.co';
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_KEY || process.argv[3] || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVqY2twaWJsa3NrcXNob2FrYW55Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc4NDU5MjQ3MCwiZXhwIjoyMTAwMTY4NDcwfQ.4lD8KNyFKuahUBvUFfHSvv23tKqzn5qfoQ5tTmVmxh0';

const uploadsDir = path.join(projectRoot, 'public', 'uploads');
const dataDir = path.join(projectRoot, 'data');
const configDir = path.join(projectRoot, 'config');

if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

const dbPath = path.join(dataDir, 'profile.db');
const db = new DatabaseSync(dbPath);

// Ensure tables exist
db.exec(`
  CREATE TABLE IF NOT EXISTS profile (
    id INTEGER PRIMARY KEY,
    data TEXT NOT NULL,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS media_files (
    id INTEGER PRIMARY KEY,
    filename TEXT UNIQUE NOT NULL,
    original_name TEXT,
    mimetype TEXT,
    size INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

const headers = {
  'apikey': SUPABASE_KEY,
  'Authorization': `Bearer ${SUPABASE_KEY}`,
  'Content-Type': 'application/json'
};

async function syncProfileData() {
  console.log('🔄 Đang kéo dữ liệu Profile từ Supabase...');
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/profile_data?id=eq.1&select=data`, {
      headers
    });

    if (!res.ok) {
      throw new Error(`HTTP ${res.status}: ${await res.text()}`);
    }

    const rows = await res.json();
    if (rows && rows.length > 0 && rows[0].data) {
      const profileData = rows[0].data;

      // 1. Save to SQLite
      const stmt = db.prepare(`
        INSERT INTO profile (id, data, updated_at)
        VALUES (1, ?, CURRENT_TIMESTAMP)
        ON CONFLICT(id) DO UPDATE SET data = excluded.data, updated_at = CURRENT_TIMESTAMP
      `);
      stmt.run(JSON.stringify(profileData));

      // 2. Backup to config/profile.json
      const configPath = path.join(configDir, 'profile.json');
      fs.writeFileSync(configPath, JSON.stringify(profileData, null, 2), 'utf8');

      console.log('✅ Đã lưu profile data vào SQLite và config/profile.json');
      return profileData;
    } else {
      console.log('ℹ️ Không tìm thấy profile data trên Supabase, giữ nguyên cấu hình hiện tại.');
      return null;
    }
  } catch (err) {
    console.error('❌ Lỗi khi tải profile data:', err.message);
    return null;
  }
}

async function syncMediaFiles() {
  console.log('\n📥 Đang quét danh sách hình ảnh, video, audio trong Supabase Storage (bucket "uploads")...');
  try {
    const listRes = await fetch(`${SUPABASE_URL}/storage/v1/object/list/uploads`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        prefix: '',
        limit: 1000,
        offset: 0,
        sortBy: { column: 'name', order: 'asc' }
      })
    });

    if (!listRes.ok) {
      throw new Error(`HTTP ${listRes.status}: ${await listRes.text()}`);
    }

    const files = await listRes.json();
    const validFiles = files.filter(f => f.name && f.name !== '.emptyFolderPlaceholder');

    console.log(`🔍 Tìm thấy ${validFiles.length} tệp trên Supabase Storage.`);

    let downloadedCount = 0;
    let skippedCount = 0;

    for (const file of validFiles) {
      const filename = file.name;
      const targetPath = path.join(uploadsDir, filename);

      if (fs.existsSync(targetPath)) {
        console.log(`  ⏩ Đã có sẵn: ${filename}`);
        skippedCount++;
      } else {
        process.stdout.write(`  ⬇️ Đang tải: ${filename}... `);
        const downloadRes = await fetch(`${SUPABASE_URL}/storage/v1/object/public/uploads/${encodeURIComponent(filename)}`, {
          headers
        });

        if (!downloadRes.ok) {
          console.log(`❌ Lỗi (HTTP ${downloadRes.status})`);
          continue;
        }

        const buffer = Buffer.from(await downloadRes.arrayBuffer());
        fs.writeFileSync(targetPath, buffer);
        console.log(`✅ (${(buffer.length / 1024).toFixed(1)} KB)`);
        downloadedCount++;
      }

      // Record in SQLite media_files
      try {
        const insertStmt = db.prepare(`
          INSERT INTO media_files (filename, original_name, mimetype, size)
          VALUES (?, ?, ?, ?)
          ON CONFLICT(filename) DO NOTHING
        `);
        const stats = fs.statSync(targetPath);
        insertStmt.run(filename, filename, file.metadata?.mimetype || 'application/octet-stream', stats.size);
      } catch (e) {
        // ignore
      }
    }

    console.log(`\n🎉 Hoàn thành tải media: Tải mới ${downloadedCount} tệp, Bỏ qua ${skippedCount} tệp đã có.`);
  } catch (err) {
    console.error('❌ Lỗi khi tải media:', err.message);
  }
}

async function main() {
  console.log('=====================================================');
  console.log('🚀 BẮT ĐẦU ĐỒNG BỘ TOÀN BỘ DỮ LIỆU & MEDIA TỪ SUPABASE');
  console.log(`🌐 Supabase URL: ${SUPABASE_URL}`);
  console.log(`📁 Thư mục lưu media: ${uploadsDir}`);
  console.log('=====================================================\n');

  await syncProfileData();
  await syncMediaFiles();

  console.log('\n✨ ĐỒNG BỘ HOÀN TẤT! Tất cả hình ảnh, video, audio và profile đã được lưu trên máy cục bộ.');
}

main().catch(console.error);
