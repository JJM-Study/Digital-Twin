package io.github.jjmstudy.twin;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import static io.github.jjmstudy.twin.CellModels.*;

@Service
class CellService {
    private final CellMapper mapper;
    CellService(CellMapper mapper) { this.mapper = mapper; }

    @Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
    public Dashboard dashboard() { return new Dashboard(mapper.machines(), mapper.events()); }

    @Transactional
    public void apply(String id, Command command) {
        Order order = mapper.lockOrder(id);
        if (order == null) throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        if (order.revision() != command.revision()) throw new ResponseStatusException(HttpStatus.CONFLICT);

        boolean running = order.status().equals("RUNNING");
        int produced = order.produced();
        String status;
        long now = System.currentTimeMillis();
        Long duration = null;
        switch (command.action()) {
            case START -> {
                if (!order.status().equals("READY") && !order.status().equals("PAUSED")) throw conflict();
                status = "RUNNING";
            }
            case PAUSE -> {
                if (!running) throw conflict();
                status = "PAUSED";
            }
            case CYCLE -> {
                if (!running) throw conflict();
                produced++;
                duration = Math.max(0, now - order.cycleStarted());
                status = produced == order.targetQty() ? "DONE" : "RUNNING";
            }
            default -> throw new IllegalArgumentException();
        }
        mapper.update(id, status, produced, status.equals("RUNNING") ? now : null, duration);
        mapper.log(id, command.action().name(), now, duration);
    }

    private ResponseStatusException conflict() { return new ResponseStatusException(HttpStatus.CONFLICT); }
}
