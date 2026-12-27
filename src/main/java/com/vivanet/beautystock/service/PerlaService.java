package com.vivanet.beautystock.service;

import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.vivanet.beautystock.entity.Configuracion;
import com.vivanet.beautystock.entity.Producto;
import com.vivanet.beautystock.repository.ProductoRepository;

/** Catalogo de bisuteria Perla: se enciende o se apaga, y sus productos se escogen uno por uno. */
@Service
public class PerlaService implements ApplicationRunner {

    private final ConfiguracionService configuracion;
    private final ProductoRepository productos;

    public PerlaService(ConfiguracionService configuracion, ProductoRepository productos) {
        this.configuracion = configuracion;
        this.productos = productos;
    }

    /**
     * Una sola vez por base de datos: marca para Perla los productos de la categoria "Joyeria".
     * Si no hay ninguno (un negocio nuevo), Perla queda apagado y no aparece en ninguna parte.
     */
    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        Configuracion c = configuracion.obtener();
        if (c.isPerlaPreparado()) {
            return;
        }
        boolean hayActivos = false;
        for (Producto p : productos.findAllByOrderByNombreAsc()) {
            if (p.getCategoria() != null
                    && ProductoService.normalizar(p.getCategoria().getNombre()).equals("joyeria")) {
                p.setEnPerla(true);
                hayActivos |= p.isActivo();
            }
        }
        c.setPerlaHabilitado(hayActivos);
        c.setPerlaPreparado(true);
    }

    @Transactional
    public boolean habilitado() {
        return configuracion.obtener().isPerlaHabilitado();
    }

    @Transactional
    public boolean habilitar(boolean si) {
        configuracion.obtener().setPerlaHabilitado(si);
        return si;
    }
}
