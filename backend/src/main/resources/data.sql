INSERT INTO machine VALUES ('MC-01','CNC 가공기',-3.2,0), ('MC-02','검사 스테이션',3.2,0);
INSERT INTO work_order (id,machine_id,part_name,target_qty,standard_seconds) VALUES
 ('WO-101','MC-01','알루미늄 하우징',12,12), ('WO-102','MC-02','치수 검사 시편',8,18);
