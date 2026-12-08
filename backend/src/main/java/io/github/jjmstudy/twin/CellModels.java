package io.github.jjmstudy.twin;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import java.util.List;

final class CellModels {
    private CellModels() {}

    enum Action { START, PAUSE, CYCLE }

    record Command(@NotNull Action action, @NotNull @Min(0) Long revision) {}
    record Machine(String id, String name, double xCoord, double zCoord, String orderId,
                   String partName, int targetQty, int standardSeconds, int produced,
                   String status, Long cycleStarted, Long lastCycleMs, long revision, boolean warning) {}
    record Event(long id, String orderId, String kind, long occurredAt, Long cycleMs) {}
    record Dashboard(List<Machine> machines, List<Event> events) {}
    record Order(String id, String status, int produced, int targetQty, Long cycleStarted, long revision) {}
}
