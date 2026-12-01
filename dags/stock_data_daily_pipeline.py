import pendulum
from airflow import DAG
from airflow.operators.bash import BashOperator

with DAG(
    dag_id="stock_data_daily_pipeline",
    description="ดึง ตรวจ และโหลดข้อมูลหุ้นรายวัน",
    schedule="0 10 * * *",
    start_date=pendulum.datetime(2026, 12, 1, tz="Asia/Bangkok"),
    catchup=False,
    tags=["stock", "etl"],
) as dag:
    daily = BashOperator(
        task_id="daily",
        bash_command="cd /opt/stock-data/src && python main.py --steps daily",
    )

    build = BashOperator(
        task_id="build",
        bash_command="cd /opt/stock-data/src && python main.py --steps build",
    )

    quality_files = BashOperator(
        task_id="quality_files",
        bash_command="cd /opt/stock-data/src && python main.py --steps quality_files",
    )

    load = BashOperator(
        task_id="load",
        bash_command="cd /opt/stock-data/src && python main.py --steps load",
    )

    quality_db = BashOperator(
        task_id="quality_db",
        bash_command="cd /opt/stock-data/src && python main.py --steps quality_db",
    )

    zones = BashOperator(
        task_id="zones",
        bash_command="cd /opt/stock-data/src && python main.py --steps zones",
    )

    daily >> build >> quality_files >> load >> quality_db >> zones