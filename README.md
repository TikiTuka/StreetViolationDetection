# Street Violation Detection

Hệ thống phát hiện vi phạm đường phố gồm hai chức năng chính:

- Bản đồ thu thập ảnh từ Mapillary, phân tích vi phạm từng ảnh qua AI.
- Tải lên video, chạy YOLO tracking và hiển thị kết quả vi phạm.

## Yêu cầu

| Thành phần | Phiên bản |
|---|---|
| Python | 3.11 hoặc 3.12 |
| Node.js | 18+ |
| npm | 9+ |

Tài khoản ngoài cần có: Supabase, Cloudflare R2, Mapillary API token.

## Cấu trúc dự án

```
StreetViolationDetection/
├── backend/          FastAPI
├── frontend/         Next.js 14
├── crawl/            Script crawl Mapillary
└── .env              Biến môi trường (không commit)
```

## Biến môi trường

Sao chép và điền giá trị vào `.env` tại thư mục gốc:

```
SUPABASE_URL=
SUPABASE_ANON_KEY=
SUPABASE_SERVICE_KEY=

R2_PUBLIC_URL=
R2_BUCKET_NAME=mapillary-images

ACCESS_KEY=
SECRET_KEY=
ACCOUNT_ID=
R2_VIDEO_BUCKET=videos
R2_VIDEO_PUBLIC_URL=

MAPILLARY_TOKEN=

BACKEND_HOST=0.0.0.0
BACKEND_PORT=8000
BACKEND_CORS_ORIGINS=http://localhost:3000

NEXT_PUBLIC_API_URL=http://localhost:8000

YOLO_API_URL=
YOLO_TRACK_API_URL=https://emsimv10--yolo-illegal-parking-server-fastapi-app-dev.modal.run

CAPTION_API_URL=https://emsimv10--qwen3-vl-caption-server-fastapi-app-dev.modal.run/caption_url
```

**Supabase:** Dashboard > Settings > API.

**R2:** Tạo hai bucket `mapillary-images` (ảnh) và `videos` (video). Bật Public Access trên cả hai. Vào Manage R2 API Tokens, tạo token với quyền Object Read & Write.

## Cài đặt backend

```bash
cd backend
python -m venv .venv

# Windows
.\.venv\Scripts\Activate.ps1

# macOS / Linux
source .venv/bin/activate

pip install -r requirements.txt
```

## Cài đặt frontend

```bash
cd frontend
npm install
```

## Chạy dự án

Mở hai terminal riêng biệt.

**Terminal 1 — backend:**

```bash
cd backend
.\.venv\Scripts\Activate.ps1
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

**Terminal 2 — frontend:**

```bash
cd frontend
npm run dev
```

Truy cập: [http://localhost:3000](http://localhost:3000)

API docs: [http://localhost:8000/docs](http://localhost:8000/docs)

## Supabase — cấu trúc bảng

```sql
CREATE TABLE mapillary_images (
    id BIGSERIAL PRIMARY KEY,
    provider TEXT,
    provider_image_id TEXT UNIQUE,
    sequence_id TEXT,
    longitude DOUBLE PRECISION,
    latitude DOUBLE PRECISION,
    captured_at TIMESTAMP,
    compass_angle FLOAT,
    is_pano BOOLEAN,
    tile_key TEXT,
    metadata JSONB,
    created_at TIMESTAMP DEFAULT NOW()
);
```

Sau khi tạo bảng, chạy crawler để nạp dữ liệu:

```bash
cd crawl
pip install requests mapbox-vector-tile python-dotenv
python crawl_mapillary.py hoakhanh
```

## Ghi chú

- YOLO model (`yolo_violation.pt`) đặt tại `backend/app/modules/yolo/models/`. Nếu không có, backend dùng mock.
- `YOLO_API_URL` để trống nếu chưa có model riêng.
- Supabase mặc định giới hạn 1000 dòng mỗi request. Vào Settings > API > Max Rows để tăng nếu cần.
