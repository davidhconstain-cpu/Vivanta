package com.vivanet.beautystock.entity;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;

/**
 * Pedido al proveedor que todavia no ha llegado (mercancia en transito).
 *
 * No toca el inventario, ni la deuda con el proveedor, ni los reportes: es solo una lista
 * guardada. Cuando la mercancia llega se "recibe": se registra como una compra normal
 * (Compra) y este pedido se borra.
 */
@Entity
@Table(name = "compras_transito")
public class CompraTransito {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private LocalDateTime creadaEn = LocalDateTime.now();
    private LocalDateTime actualizadaEn = LocalDateTime.now();

    /** Dia en que se hizo el pedido al proveedor. */
    private LocalDate fechaPedido;

    /** Dia en que se espera que llegue (opcional). */
    private LocalDate fechaEstimada;

    private String proveedor;

    @Column(length = 500)
    private String nota;

    @OneToMany(mappedBy = "transito", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("id")
    private List<CompraTransitoItem> items = new ArrayList<>();

    public Long getId() { return id; }
    public LocalDateTime getCreadaEn() { return creadaEn; }
    public LocalDateTime getActualizadaEn() { return actualizadaEn; }
    public void setActualizadaEn(LocalDateTime actualizadaEn) { this.actualizadaEn = actualizadaEn; }
    public LocalDate getFechaPedido() { return fechaPedido; }
    public void setFechaPedido(LocalDate fechaPedido) { this.fechaPedido = fechaPedido; }
    public LocalDate getFechaEstimada() { return fechaEstimada; }
    public void setFechaEstimada(LocalDate fechaEstimada) { this.fechaEstimada = fechaEstimada; }
    public String getProveedor() { return proveedor; }
    public void setProveedor(String proveedor) { this.proveedor = proveedor; }
    public String getNota() { return nota; }
    public void setNota(String nota) { this.nota = nota; }
    public List<CompraTransitoItem> getItems() { return items; }
}
