package com.vivanet.beautystock.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import com.vivanet.beautystock.entity.CompraTransito;

public interface CompraTransitoRepository extends JpaRepository<CompraTransito, Long> {

    @Query("select t from CompraTransito t order by t.fechaEstimada nulls last, t.id")
    List<CompraTransito> enOrden();

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("delete from CompraTransitoItem i where i.transito.id = :id")
    int borrarItems(Long id);

    /**
     * Borra el pedido y dice cuantos borro (0 si ya no existia). Asi, si dos personas reciben
     * el mismo pedido al tiempo, la segunda recibe 0 y su compra no se registra (no se duplica).
     */
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("delete from CompraTransito t where t.id = :id")
    int borrar(Long id);
}
