# Stock Data Pipeline และการหาโซนแนวรับ–แนวต้าน

โปรเจกต์ Python สำหรับดึงข้อมูลราคาหุ้นรายวันจาก Financial Modeling Prep (FMP) ตรวจคุณภาพข้อมูล จัดเก็บลง PostgreSQL และคำนวณโซนแนวรับ–แนวต้านจากราคาในอดีต

> โปรเจกต์นี้ทำเพื่อการเรียนรู้และเป็นผลงาน portfolio ผลวิเคราะห์ไม่ใช่คำแนะนำในการลงทุน

## โปรเจกต์ทำอะไรบ้าง

1. ดึงข้อมูลราคาเปิด/สูงสุด/ต่ำสุด/ปิด และปริมาณซื้อขายรายวันจาก FMP
2. เก็บข้อมูลดิบเป็นไฟล์ JSON
3. ทำความสะอาดและสร้างแท่งราคาในหลายช่วงเวลา ได้แก่ รายวัน รายสัปดาห์ รายเดือน รายไตรมาส ครึ่งปี และรายปี
4. ตรวจคุณภาพข้อมูลก่อนและหลังโหลดเข้า PostgreSQL
5. โหลดข้อมูลลง PostgreSQL โดยใช้การ upsert: ถ้าพบหุ้น ช่วงเวลา และวันที่เดิม จะอัปเดตแถวเดิมแทนการเพิ่มซ้ำ
6. คำนวณโซนแนวรับ–แนวต้าน แล้วบันทึกผลลง PostgreSQL

โปรเจกต์ใช้ข้อมูลราคาหุ้นรายวันแบบ EOD จาก FMP และสร้างช่วงเวลาที่ยาวขึ้นจากข้อมูลรายวัน รองรับเฉพาะ `D`, `W`, `M`, `3M`, `6M` และ `12M` โดยไม่มีการดึงข้อมูลรายชั่วโมง

## ภาพรวม pipeline

```mermaid
flowchart LR
    A[FMP: ราคาหุ้นรายวัน] --> B[ไฟล์ JSON ดิบ]
    B --> C[เตรียมข้อมูลและสร้างแท่งราคา]
    C --> D[ตรวจคุณภาพไฟล์ CSV]
    D --> E[โหลดเข้า PostgreSQL]
    E --> F[ตรวจคุณภาพในฐานข้อมูล]
    F --> G[คำนวณแนวรับ–แนวต้าน]
    G --> H[ตาราง sr_zones]
```

## เครื่องมือที่ใช้

- Python 3.12
- pandas และ NumPy
- PostgreSQL 17
- FMP API
- pytest และ GitHub Actions

## เว็บเดโม StockZone

โฟลเดอร์ [`web/`](web/README.md) มีเว็บ Next.js สำหรับดูราคาปิดและแนวรับ–แนวต้านจากฐานข้อมูล PostgreSQL ของโปรเจกต์โดยตรง โดยอ่าน `price_bars` และ `sr_zones` ผ่าน API ฝั่งเซิร์ฟเวอร์ ข้อมูลเชื่อมต่อฐานข้อมูลจะไม่ถูกส่งไปยัง browser

เว็บไม่ต้องใช้ FMP API key เพื่ออ่านข้อมูลที่อยู่ในฐานข้อมูลแล้ว; API key ใช้เฉพาะเมื่อ pipeline ต้องดึงราคาชุดใหม่จาก FMP การเปิดเว็บเป็นสาธารณะต้องตั้ง PostgreSQL ที่ hosting เข้าถึงได้และเก็บ credentials เป็น server-side environment variables ดูขั้นตอนที่ [`web/README.md`](web/README.md)

## โครงสร้างไฟล์

```text
.
├── .github/workflows/tests.yml  # รันทดสอบอัตโนมัติบน GitHub
├── .env.example                 # ตัวอย่างค่าตั้งต้นสำหรับ local
├── docker-compose.yml           # ตั้งค่า PostgreSQL สำหรับเครื่อง local
├── pytest.ini                   # ตั้งค่า pytest
├── requirements.txt             # ไลบรารีที่ต้องติดตั้ง
└── src/
    ├── analysis/                 # คำนวณแนวรับ–แนวต้านและสัญญาณ
    ├── ingestion/                # ดึงข้อมูลจาก FMP
    ├── load/                     # โหลดข้อมูลเข้า PostgreSQL
    ├── quality/                  # ตรวจคุณภาพข้อมูล
    ├── tests/                    # ทดสอบการแปลง ตรวจคุณภาพ และ upsert
    ├── transform/                # เตรียมข้อมูลและสร้างแท่งราคา
    └── main.py                   # จุดเริ่มต้นสำหรับรัน pipeline
```

## สิ่งที่ต้องเตรียม

- Python 3.12
- Docker Desktop หรือ Docker ที่ใช้ Docker Compose ได้
- FMP API key ที่มีสิทธิ์เรียก Historical Price EOD Full
- Git

## วิธีติดตั้ง

### 1. ดาวน์โหลดโปรเจกต์

เปิด PowerShell แล้วรัน:

```powershell
git clone https://github.com/sinzyxz/Stock-Data.git
cd Stock-Data
```

### 2. สร้าง virtual environment และติดตั้งไลบรารี

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
```

บน macOS/Linux ใช้:

```bash
python3.12 -m venv .venv
source .venv/bin/activate
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
```

### 3. ตั้งค่า API key และ PostgreSQL

คัดลอกไฟล์ตัวอย่างเป็น `.env` ที่โฟลเดอร์หลักของโปรเจกต์:

บน PowerShell:

```powershell
Copy-Item .env.example .env
```

บน macOS/Linux:

```bash
cp .env.example .env
```

จากนั้นเปิด `.env` แล้วใส่ FMP API key ของตัวเอง:

```dotenv
FMP_API_KEY=your_fmp_api_key
POSTGRES_HOST=POSTGRES_HOST
POSTGRES_PORT=POSTGRES_PORT
POSTGRES_DB=POSTGRES_DB
POSTGRES_USER=POSTGRES_USER
POSTGRES_PASSWORD=POSTGRES_PASSWORD
```

อย่า commit หรือ push ไฟล์ `.env` ขึ้น GitHub

Docker Compose เปิด PostgreSQL ที่พอร์ต `5433` บนเครื่อง และส่งต่อไปยังพอร์ต `5432` ใน container โดยอ่าน user, password, database และ host port จาก `.env` ชุดเดียวกับแอป หากเปลี่ยนค่า ให้ใช้ค่าเดียวกันทั้งตอนรัน Compose และเชื่อมต่อจากแอป

ถ้าเคยเปิด PostgreSQL ด้วย Docker Compose มาก่อน ค่าเริ่มต้นจะถูกเก็บอยู่ใน volume เดิม การแก้ `POSTGRES_PASSWORD` ใน `.env` ไม่เปลี่ยนรหัสผ่านของฐานข้อมูลที่สร้างไปแล้ว ต้องใช้ข้อมูลรับรองเดิมหรือเปลี่ยนรหัสผ่านภายใน PostgreSQL ก่อน

### 4. เปิด PostgreSQL

รันจากโฟลเดอร์หลักของโปรเจกต์ โดยเปลี่ยน working directory เป็น `src` เพื่อให้ path ของข้อมูลตรงกับโครงสร้างปัจจุบัน:

```powershell
docker compose up -d postgres
```

ข้อมูลในฐานข้อมูลจะเก็บใน Docker volume ชื่อ `postgres_data`

## วิธีรัน pipeline

ก่อนรัน ให้เปลี่ยนไปที่โฟลเดอร์ `src`:

```powershell
Set-Location src
python main.py
```

คำสั่งนี้รันตามลำดับ:

1. `daily` — ดึงราคาหุ้นรายวันจาก FMP และบันทึก JSON ดิบ
2. `build` — เตรียมข้อมูลและสร้างแท่งราคารายวัน รายสัปดาห์ รายเดือน รายไตรมาส ครึ่งปี และรายปี
3. `quality_files` — ตรวจข้อมูลใน CSV และเขียนรายงานคุณภาพ
4. `load` — โหลดข้อมูลเข้า PostgreSQL
5. `quality_db` — ตรวจข้อมูลที่โหลดใน PostgreSQL
6. `zones` — คำนวณและบันทึกโซนแนวรับ–แนวต้าน พร้อมพิมพ์สัญญาณที่เข้าเงื่อนไข

ขั้นตอน ingestion retry ข้อผิดพลาดชั่วคราวและแบ่งช่วงวันที่ใหม่เมื่อคำขอชนเพดาน 5,000 แถว หากบางหุ้นยังดึงไม่ได้ ระบบจะบันทึกผลแยกตามหุ้นและหยุดก่อนสร้าง bars เพื่อไม่ให้ขั้นตอนถัดไปใช้ข้อมูลค้างโดยไม่รู้ตัว หุ้นที่สำเร็จและ checkpoint จะถูกเก็บไว้ เมื่อรันซ้ำระบบจะลองทุกหุ้นอีกครั้ง โดยหุ้นที่สำเร็จจะดึงเฉพาะช่วงล่าสุดพร้อมย้อนซ้ำ 7 วันเพื่อเก็บข้อมูลที่มาช้าหรือถูกปรับแก้

ตัวอย่างรันเฉพาะบางขั้น:

```powershell
# ดึงข้อมูลรายวันเท่านั้น
python main.py --steps daily

# สร้าง bars แล้วตรวจไฟล์ CSV
python main.py --steps build quality_files

# โหลดไฟล์ที่มีอยู่ ตรวจฐานข้อมูล แล้วคำนวณ zones
python main.py --steps load quality_db zones
```

รายชื่อหุ้นและช่วงวันที่ตั้งค่าไว้ใน `src/ingestion/ingest_prices.py`

## การตรวจคุณภาพข้อมูล

รายงานจะแยกตามหุ้นและช่วงเวลา โดยตรวจจำนวนแท่ง ช่วงวันที่ ข้อมูล OHLC ว่างหรือผิดตรรกะ ราคาที่ไม่เป็นบวก timestamp ซ้ำ volume ติดลบ ช่วงวันที่ห่างผิดปกติ และราคาที่เปลี่ยนแปลงมาก

สถานะในรายงาน:

- `OK` — ไม่พบข้อผิดพลาดหรือช่วงข้อมูลที่น่าสงสัยตามกฎที่ตั้งไว้
- `CHECK` — พบช่วงวันที่ห่างหรือราคากระโดด ควรตรวจสอบเพิ่มเติม
- `ERROR` — พบปัญหาข้อมูล เช่น OHLC ว่าง/ผิดตรรกะ ราคาไม่เป็นบวก timestamp ซ้ำ หรือ volume ติดลบ; pipeline จะหยุดก่อนโหลดจากไฟล์ และตรวจซ้ำหลังโหลดก่อนคำนวณ zones

ไฟล์รายงานชื่อ `data/quality_report.csv` อยู่ใต้ working directory ที่ใช้รันโปรแกรม ใน pipeline ปกติ `ERROR` จะหยุดก่อนโหลดข้อมูลจากไฟล์ ส่วนการเรียก quality check โดยตรงยังเลือกให้รายงานอย่างเดียวได้

## ตารางใน PostgreSQL

### `price_bars`

เก็บแท่งราคา OHLCV โดยมีคีย์หลัก `(symbol, timeframe, ts)`

| คอลัมน์ | ความหมาย |
| --- | --- |
| `symbol` | รหัสหุ้น |
| `timeframe` | ช่วงเวลา เช่น `D`, `W`, `M`, `3M`, `6M`, `12M` |
| `ts` | วันที่ของแท่งราคา |
| `open`, `high`, `low`, `close` | ราคาเปิด สูงสุด ต่ำสุด และปิด |
| `volume` | ปริมาณซื้อขาย |
| `is_complete` | ระบุว่าแท่งราคาถูกมองว่าปิดสมบูรณ์แล้วหรือไม่ |

### `sr_zones`

เก็บโซนแนวรับ–แนวต้าน เช่น ประเภทโซน ขอบล่าง/ขอบบน ราคากลาง คะแนน ช่วงเวลาที่พบโซน จำนวนครั้งที่ราคาแตะ และระยะห่างจากราคาปัจจุบัน

## วิธีคำนวณแนวรับ–แนวต้าน

ระบบใช้แท่งราคาที่ปิดแล้วในแต่ละช่วงเวลา โดยย่อคือ:

1. ใช้ ATR ปรับความกว้างของช่วงราคาให้สัมพันธ์กับความผันผวน
2. นับระดับราคาจาก open, high, low และ close ที่เกิดซ้ำ
3. เลือกบริเวณที่มีการแตะหลายครั้งเป็นโซนที่มีโอกาสสำคัญ
4. ใช้ความหนาแน่นของ volume ช่วยปรับคะแนน
5. รวมโซนที่ทับซ้อนกันระหว่างช่วงเวลา และให้น้ำหนักช่วงเวลาที่ยาวกว่าสูงกว่า
6. ระบุโซนใต้ราคาปิดรายวันล่าสุดเป็นแนวรับ และโซนเหนือราคาเป็นแนวต้าน

ระบบจะแสดงสัญญาณเมื่อพบรูปแบบราคาดีดจากโซนแนวรับตามเงื่อนไขที่เขียนไว้ แต่ไม่ได้ส่งคำสั่งซื้อขาย

## ทดสอบและ GitHub Actions

รัน tests ในเครื่องจากโฟลเดอร์หลัก:

```powershell
python -m pytest -q
```

tests ครอบคลุมการเตรียมแท่งราคา กฎตรวจคุณภาพ และการ upsert เข้า PostgreSQL ส่วน GitHub Actions จะติดตั้ง dependencies เปิด PostgreSQL ชั่วคราว แล้วรัน tests อัตโนมัติเมื่อมีการ push หรือ Pull Request

## ข้อจำกัดปัจจุบัน

- รองรับเฉพาะข้อมูลราคาหุ้นรายวันจาก FMP และแท่งช่วงเวลาที่ยุบรวมจากข้อมูลรายวัน ไม่มี ingestion หรือการแปลงข้อมูล 1H/4H
- การเข้าถึงข้อมูลและช่วงย้อนหลังขึ้นอยู่กับแพ็กเกจ FMP และความครอบคลุมของแต่ละหุ้น
- โค้ดตั้งช่วงขอข้อมูลแรกตั้งแต่ `1900-01-01` ถึงวันที่รัน และแบ่งช่วงย่อยอัตโนมัติเมื่อคำตอบถึงเพดาน 5,000 แถวต่อคำขอตามข้อกำหนดของ [FMP Historical Price EOD Full](https://site.financialmodelingprep.com/developer/docs/stable/historical-price-eod-full); ความครบถ้วนยังขึ้นกับสิทธิ์ใช้งานและความครอบคลุมข้อมูลของ FMP
- daily bar ถูกกำหนดว่า complete ในขั้น build ควรรันหลังตลาดปิด หากต้องการใช้ข้อมูลรายวันล่าสุด
- การ retry ครอบคลุมปัญหา network และ HTTP ชั่วคราว; ข้อผิดพลาดสิทธิ์ เช่น HTTP 402 จะไม่ retry และต้องแก้แพ็กเกจ/API access ก่อน
- checkpoint และ manifest อยู่ใน `data/state/` และ `data/ingestion_runs/` ซึ่งเป็นไฟล์ local ที่ถูก ignore โดย Git; หากย้ายเครื่องหรือสร้าง environment ใหม่ ต้องเก็บ/ย้าย state ให้ตรงกับ raw history หรือเริ่ม backfill ใหม่
