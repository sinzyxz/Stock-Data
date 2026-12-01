FROM apache/airflow:2.10.5

COPY requirements-airflow.txt /requirements-airflow.txt

# Keep Airflow's tested dependencies from its image constraints, then add the
# application's runtime libraries in a separate resolver step.
RUN pip install --no-cache-dir \
    "apache-airflow==2.10.5" \
    --constraint "${HOME}/constraints.txt" \
    && pip install --no-cache-dir \
    "apache-airflow==2.10.5" \
    -r /requirements-airflow.txt
