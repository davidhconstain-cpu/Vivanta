package com.vivanet.beautystock.repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

import com.vivanet.beautystock.entity.EstadoPedido;
import com.vivanet.beautystock.entity.Pedido;

import jakarta.persistence.LockModeType;

public interface PedidoRepository extends JpaRepository<Pedido, Long> {

    List<Pedido> findTop200ByOrderByIdDesc();

    long countByEstado(EstadoPedido estado);

    long countByEstadoAndFechaHoraBefore(EstadoPedido estado, LocalDateTime limite);

    /** El pedido reservado para quien lo cambia: con doble clic no se crean dos ventas ni dos pagos. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from Pedido p where p.id = :id")
    Optional<Pedido> paraCambiar(Long id);

    /** Unidades reservadas por pedidos pendientes: [productoId, cantidad]. */
    @Query("select i.producto.id, sum(i.cantidad) from PedidoItem i where i.pedido.estado = com.vivanet.beautystock.entity.EstadoPedido.PENDIENTE group by i.producto.id")
    List<Object[]> reservasPorProducto();

    @Query("select coalesce(sum(i.cantidad), 0) from PedidoItem i where i.producto.id = :productoId and i.pedido.estado = com.vivanet.beautystock.entity.EstadoPedido.PENDIENTE")
    long reservado(Long productoId);

    /** Unidades de cada producto apartadas por sets pedidos y pendientes: [productoId, cantidad]. */
    @Query("select c.producto.id, sum(i.cantidad * c.cantidad) from PedidoItem i, ComboItem c where c.combo = i.producto and i.pedido.estado = com.vivanet.beautystock.entity.EstadoPedido.PENDIENTE group by c.producto.id")
    List<Object[]> reservasPorSets();

    @Query("select coalesce(sum(i.cantidad * c.cantidad), 0) from PedidoItem i, ComboItem c where c.combo = i.producto and c.producto.id = :productoId and i.pedido.estado = com.vivanet.beautystock.entity.EstadoPedido.PENDIENTE")
    long reservadoPorSets(Long productoId);
}
