package com.vivanet.beautystock.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/**
 * Una politica del negocio (envios, garantias, privacidad...) que se muestra al final del catalogo.
 * El texto usa un formato sencillo: "1. Titulo" es un subtitulo, "## Texto" un subtitulo menor,
 * "* algo" una vineta, y una linea en blanco separa parrafos.
 */
@Entity
@Table(name = "politicas")
public class Politica {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private int orden;

    @Column(nullable = false)
    private String titulo;

    @Column(columnDefinition = "text")
    private String texto;

    protected Politica() {
    }

    public Politica(int orden, String titulo, String texto) {
        this.orden = orden;
        this.titulo = titulo;
        this.texto = texto;
    }

    public Long getId() { return id; }
    public int getOrden() { return orden; }
    public String getTitulo() { return titulo; }
    public String getTexto() { return texto; }
}
