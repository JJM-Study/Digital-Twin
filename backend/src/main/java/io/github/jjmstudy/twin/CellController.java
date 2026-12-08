package io.github.jjmstudy.twin;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import static io.github.jjmstudy.twin.CellModels.*;

@RestController
@RequestMapping("/api")
class CellController {
    private final CellService cell;
    CellController(CellService cell) { this.cell = cell; }

    @GetMapping("/cell")
    Dashboard dashboard() { return cell.dashboard(); }

    @PostMapping("/orders/{id}/commands")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void apply(@PathVariable String id, @RequestBody @Valid Command command) { cell.apply(id, command); }
}
