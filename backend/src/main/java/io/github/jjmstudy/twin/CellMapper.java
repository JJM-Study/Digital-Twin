package io.github.jjmstudy.twin;

import java.util.List;
import org.apache.ibatis.annotations.*;
import static io.github.jjmstudy.twin.CellModels.*;

@Mapper
interface CellMapper {
    @Select("""
        SELECT m.id, m.name, m.x_coord, m.z_coord, w.id AS order_id, w.part_name,
               w.target_qty, w.standard_seconds, w.produced, w.status, w.cycle_started,
               w.last_cycle_ms, w.revision,
               CASE WHEN w.last_cycle_ms > w.standard_seconds * 1500 THEN TRUE ELSE FALSE END AS warning
        FROM machine m JOIN work_order w ON w.machine_id=m.id ORDER BY m.id
        """)
    List<Machine> machines();

    @Select("SELECT id, order_id, kind, occurred_at, cycle_ms FROM production_event ORDER BY id DESC LIMIT 20")
    List<Event> events();

    @Select("SELECT id,status,produced,target_qty,cycle_started,revision FROM work_order WHERE id=#{id} FOR UPDATE")
    Order lockOrder(String id);

    @Update("""
        UPDATE work_order SET status=#{status}, produced=#{produced}, cycle_started=#{started},
          last_cycle_ms=COALESCE(#{duration}, last_cycle_ms), revision=revision+1 WHERE id=#{id}
        """)
    void update(@Param("id") String id, @Param("status") String status, @Param("produced") int produced,
                @Param("started") Long started, @Param("duration") Long duration);

    @Insert("INSERT INTO production_event(order_id,kind,occurred_at,cycle_ms) VALUES(#{id},#{kind},#{time},#{duration})")
    void log(@Param("id") String id, @Param("kind") String kind, @Param("time") long time, @Param("duration") Long duration);
}
