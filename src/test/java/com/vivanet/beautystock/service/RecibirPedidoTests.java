package com.vivanet.beautystock.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import com.vivanet.beautystock.dto.Dtos.CompraItemRequest;
import com.vivanet.beautystock.dto.Dtos.CompraRequest;
import com.vivanet.beautystock.entity.CompraTransito;
import com.vivanet.beautystock.entity.CompraTransitoItem;
import com.vivanet.beautystock.entity.Producto;
import com.vivanet.beautystock.repository.CompraTransitoRepository;

/** Recibir un pedido en camino: completo, por partes o cerrandolo con faltantes. */
class RecibirPedidoTests {

    private static final LocalDate LLEGAN = LocalDate.of(2027, 1, 15);

    private final CompraTransitoRepository repo = mock(CompraTransitoRepository.class);
    private final CompraTransitoService servicio = new CompraTransitoService(repo, mock(ProductoService.class));
    private CompraTransito pedido;

    @BeforeEach
    void preparar() {
        pedido = new CompraTransito();
        pedido.setNota("guía 123");
        pedido.setFechaEstimada(LocalDate.of(2026, 12, 20));
        agregar(1, 5);
        agregar(2, 3);
        when(repo.paraRecibir(7L)).thenReturn(Optional.of(pedido));
    }

    private void agregar(long productoId, int cantidad) {
        Producto p = mock(Producto.class);
        when(p.getId()).thenReturn(productoId);
        pedido.getItems().add(new CompraTransitoItem(pedido, p, cantidad, 1000, null));
    }

    private static CompraItemRequest llego(long productoId, int cantidad) {
        return new CompraItemRequest(productoId, cantidad, 1000, null);
    }

    private CompraRequest compra(Boolean siguen, LocalDateTime version, CompraItemRequest... items) {
        return new CompraRequest(null, null, List.of(items), 0, null, 0, null, null, false, 7L, version, siguen, LLEGAN);
    }

    private List<Integer> cantidades() {
        return pedido.getItems().stream().map(CompraTransitoItem::getCantidad).toList();
    }

    @Test
    void siLlegaTodoElPedidoSeCierra() {
        servicio.recibir(compra(true, pedido.getActualizadaEn(), llego(1, 5), llego(2, 3)), "C-0009");
        verify(repo).delete(pedido);
    }

    @Test
    void loQueFaltaSigueEnCamino() {
        LocalDateTime antes = pedido.getActualizadaEn().minusSeconds(1);
        pedido.setActualizadaEn(antes);
        servicio.recibir(compra(true, antes, llego(1, 2)), "C-0009");
        verify(repo, never()).delete(any());
        assertEquals(List.of(3, 3), cantidades());
        assertEquals(LLEGAN, pedido.getFechaEstimada());
        assertEquals("Llegó una parte en C-0009 · guía 123", pedido.getNota());
        assertTrue(pedido.getActualizadaEn().isAfter(antes));
    }

    @Test
    void siLlegaDeMasNoQuedaNadaNegativo() {
        servicio.recibir(compra(true, null, llego(1, 9), llego(3, 4)), "C-0009");
        assertEquals(List.of(3), cantidades());
    }

    @Test
    void unProductoRepetidoSeReparteEntreSusRenglones() {
        agregar(1, 4);
        servicio.recibir(compra(true, null, llego(1, 6)), "C-0009");
        assertEquals(List.of(3, 3), cantidades());
    }

    @Test
    void siYaNoLleganElPedidoSeCierra() {
        servicio.recibir(compra(false, null, llego(1, 2)), "C-0009");
        verify(repo).delete(pedido);
    }

    @Test
    void noSeRecibeDosVecesLoMismo() {
        CompraRequest compra = compra(true, pedido.getActualizadaEn().minusMinutes(1), llego(1, 2));
        assertThrows(NegocioException.class, () -> servicio.recibir(compra, "C-0009"));
        assertEquals(List.of(5, 3), cantidades());
        when(repo.paraRecibir(7L)).thenReturn(Optional.empty());
        assertThrows(NegocioException.class, () -> servicio.recibir(compra, "C-0009"));
    }
}
