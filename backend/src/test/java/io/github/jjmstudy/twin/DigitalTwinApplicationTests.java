package io.github.jjmstudy.twin;

import static io.github.jjmstudy.twin.CellModels.*;
import static org.assertj.core.api.Assertions.*;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.server.ResponseStatusException;

@SpringBootTest
class DigitalTwinApplicationTests {
    @Autowired CellService cell;
    @Autowired JdbcTemplate jdbc;

    @Test
    void recordsCyclesOnceAndStopsAtTarget() {
        var m = cell.dashboard().machines().getFirst();
        String id = m.orderId();
        cell.apply(id, new Command(Action.START, 0L));
        jdbc.update("UPDATE work_order SET cycle_started=? WHERE id=?", System.currentTimeMillis()-25_000,id);
        cell.apply(id, new Command(Action.CYCLE, 1L));
        assertThatThrownBy(() -> cell.apply(id, new Command(Action.CYCLE, 1L)))
            .isInstanceOf(ResponseStatusException.class);
        assertThat(cell.dashboard().machines().getFirst().warning()).isTrue();
        assertThat(cell.dashboard().events()).hasSize(2);
        cell.apply(id, new Command(Action.PAUSE, 2L));
        assertThatThrownBy(() -> cell.apply(id, new Command(Action.CYCLE, 3L)))
            .isInstanceOf(ResponseStatusException.class);
        cell.apply(id, new Command(Action.START, 3L));
        long revision = 4;
        for (int n=1; n<m.targetQty(); n++) cell.apply(id,new Command(Action.CYCLE,revision++));
        assertThat(cell.dashboard().machines().getFirst().status()).isEqualTo("DONE");
        assertThat(cell.dashboard().machines().getFirst().produced()).isEqualTo(m.targetQty());
        final long last = revision;
        assertThatThrownBy(() -> cell.apply(id,new Command(Action.START,last)))
            .isInstanceOf(ResponseStatusException.class);
    }
}
