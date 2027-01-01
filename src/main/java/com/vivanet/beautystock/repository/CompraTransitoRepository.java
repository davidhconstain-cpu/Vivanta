package com.vivanet.beautystock.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import com.vivanet.beautystock.entity.CompraTransito;

import jakarta.persistence.LockModeType;

public interface CompraTransitoRepository extends JpaRepository<CompraTransito, Long> {

    @Query("select t from CompraTransito t order by t.fechaEstimada nulls last, t.id")
    List<CompraTransito> enOrden();

    /** El pedido reservado para quien lo recibe: si otra persona lo recibe a la vez, espera su turno. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select t from CompraTransito t where t.id = :id")
    Optional<CompraTransito> paraRecibir(Long id);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("delete from CompraTransitoItem i where i.transito.id = :id")
    int borrarItems(Long id);

    /** Borra el pedido y dice cuantos borro (0 si ya no existia). */
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("delete from CompraTransito t where t.id = :id")
    int borrar(Long id);
}
