package com.vivanet.beautystock.entity;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

/** Un producto de un pedido en transito: cantidad pedida y costo acordado. */
@Entity
@Table(name = "compras_transito_items")
public class CompraTransitoItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false)
    private CompraTransito transito;

    @ManyToOne(optional = false)
    private Producto producto;

    private int cantidad;
    private long costoUnitario;

    /** Nota libre (por ejemplo la descripcion que venia en el archivo). */
    private String descripcion;

    protected CompraTransitoItem() {
    }

    public CompraTransitoItem(CompraTransito transito, Producto producto, int cantidad, long costoUnitario,
            String descripcion) {
        this.transito = transito;
        this.producto = producto;
        this.cantidad = cantidad;
        this.costoUnitario = costoUnitario;
        this.descripcion = descripcion;
    }

    public Long getId() { return id; }
    public CompraTransito getTransito() { return transito; }
    public Producto getProducto() { return producto; }
    public int getCantidad() { return cantidad; }
    public void setCantidad(int cantidad) { this.cantidad = cantidad; }
    public long getCostoUnitario() { return costoUnitario; }
    public long getSubtotal() { return cantidad * costoUnitario; }
    public String getDescripcion() { return descripcion; }
}
