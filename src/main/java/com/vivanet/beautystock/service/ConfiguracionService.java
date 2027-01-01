package com.vivanet.beautystock.service;

import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import com.vivanet.beautystock.dto.Dtos.ConfiguracionDto;
import com.vivanet.beautystock.dto.Dtos.MarcaDto;
import com.vivanet.beautystock.dto.Dtos.NegocioPublicoDto;
import com.vivanet.beautystock.dto.Dtos.PoliticaDto;
import com.vivanet.beautystock.entity.Configuracion;
import com.vivanet.beautystock.entity.Politica;
import com.vivanet.beautystock.repository.ConfiguracionRepository;
import com.vivanet.beautystock.repository.PoliticaRepository;

import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;

/**
 * Datos del negocio, su marca (nombre, frase, color, logos) y sus politicas.
 *
 * Cada negocio tiene su propia copia de la app y su propia base de datos, asi que aqui
 * hay una sola configuracion. Lo que antes estaba escrito a mano como "Vivanta" ahora
 * sale de aqui; para Vivanta se llena solo la primera vez con lo que ya tenia.
 */
@Service
public class ConfiguracionService implements ApplicationRunner {

    /** Color de Vivanta; tambien es el que trae un negocio nuevo hasta que elija el suyo. */
    public static final String COLOR_INICIAL = "#C65360";

    private final ConfiguracionRepository repositorio;
    private final PoliticaRepository politicas;
    private final ImagenesNube nube;
    private final String nombreInicial;
    private final EntityManager em;

    public ConfiguracionService(ConfiguracionRepository repositorio, PoliticaRepository politicas, ImagenesNube nube,
            EntityManager em,
            @Value("${NEGOCIO_NOMBRE:" + Configuracion.NOMBRE_INICIAL + "}") String nombreInicial) {
        this.repositorio = repositorio;
        this.politicas = politicas;
        this.nube = nube;
        this.nombreInicial = nombreInicial;
        this.em = em;
    }

    /** Al arrancar se deja lista la configuracion (y la marca), antes de que lleguen visitas. */
    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        obtener();
    }

    /** Devuelve la configuracion; la crea con valores iniciales la primera vez. */
    @Transactional
    public Configuracion obtener() {
        Configuracion c = repositorio.findById(1L).orElseGet(() -> {
            Configuracion nueva = new Configuracion();
            nueva.setNombreNegocio(nombreInicial);
            return repositorio.save(nueva);
        });
        if (c.getColorPrincipal() == null) {
            // Se bloquea la fila y se vuelve a mirar: si dos pedidos llegan a la vez, solo uno prepara la marca
            // (asi las politicas de Vivanta no se cargan dos veces).
            em.flush();   // si la fila es nueva, primero se escribe para poder bloquearla
            em.refresh(c, LockModeType.PESSIMISTIC_WRITE);
            if (c.getColorPrincipal() == null) {
                prepararMarca(c);
            }
        }
        return c;
    }

    /**
     * Una sola vez por base de datos: deja lista la marca. Si es Vivanta (que ya existia antes
     * de que la marca fuera configurable), se le ponen sus logos, su frase y sus politicas de siempre.
     */
    private void prepararMarca(Configuracion c) {
        c.setColorPrincipal(COLOR_INICIAL);
        String nombre = c.getNombreNegocio() == null ? "" : c.getNombreNegocio().trim();
        if (nombre.startsWith("Vivanet")) {
            nombre = "Vivanta Colección";   // nombre del primer borrador
            c.setNombreNegocio(nombre);
        }
        // Sin importar mayusculas ni espacios: "VIVANTA COLECCIÓN" tambien es Vivanta.
        if (!nombre.toLowerCase(java.util.Locale.ROOT).startsWith("vivanta")) {
            c.setFrase("");
            return;
        }
        c.setFrase("Un universo de belleza por descubrir.");
        c.setLogoUrl("/img/logo-vivanta.png");
        c.setLogoBlanco("/img/logo-blanco.png", null);
        c.setIcono("/img/isotipo-vivanta.png", null);
        if (politicas.count() == 0) {
            politicas.saveAll(leerPoliticas("marca/politicas-vivanta.txt"));
        }
    }

    /** Lee un archivo de politicas: cada una empieza con "### id | Titulo" y sigue su texto. */
    private static List<Politica> leerPoliticas(String ruta) {
        String todo;
        try (InputStream entrada = new ClassPathResource(ruta).getInputStream()) {
            todo = new String(entrada.readAllBytes(), StandardCharsets.UTF_8).replace("\r", "");
        } catch (IOException e) {
            // Mejor no arrancar que arrancar sin politicas: Render deja funcionando la version anterior
            // y la marca se vuelve a preparar en el proximo despliegue.
            throw new IllegalStateException("No se encontró " + ruta + " dentro de la app", e);
        }
        List<Politica> lista = new ArrayList<>();
        for (String bloque : todo.split("(?m)^### ")) {
            if (bloque.isBlank()) {
                continue;
            }
            int salto = bloque.indexOf('\n');
            String cabeza = salto < 0 ? bloque : bloque.substring(0, salto);
            String titulo = cabeza.contains("|") ? cabeza.substring(cabeza.indexOf('|') + 1).trim() : cabeza.trim();
            String texto = salto < 0 ? "" : bloque.substring(salto + 1).trim();
            lista.add(new Politica(lista.size(), titulo, texto));
        }
        if (lista.isEmpty()) {
            throw new IllegalStateException(ruta + " no tiene políticas");
        }
        return lista;
    }

    @Transactional
    public ConfiguracionDto consultar() {
        return aDto(obtener());
    }

    @Transactional
    public ConfiguracionDto guardar(ConfiguracionDto datos) {
        Configuracion c = obtener();
        c.setNombreNegocio(datos.nombreNegocio());
        c.setTelefono(datos.telefono());
        c.setWhatsapp(datos.whatsapp());
        c.setDireccion(datos.direccion());
        c.setCorreo(datos.correo());
        c.setHorarios(datos.horarios());
        c.setInstagram(datos.instagram());
        c.setFacebook(datos.facebook());
        c.setTiktok(datos.tiktok());
        c.setPorcentajeIncremento(datos.porcentajeIncremento());
        c.setCostoDomicilio(datos.costoDomicilio());
        c.setMetaVentasMes(datos.metaVentasMes());
        c.setMetaUtilidadMes(datos.metaUtilidadMes());
        c.setEnvioGratisDesde(datos.envioGratisDesde());
        c.setCatalogoHabilitado(datos.catalogoHabilitado());
        c.setMostrarAgotados(datos.mostrarAgotados());
        c.setNotasRecibo(datos.notasRecibo());
        c.setDatosPago(datos.datosPago());
        c.setReciboMostrarLogo(datos.reciboMostrarLogo());
        c.setReciboMostrarDireccion(datos.reciboMostrarDireccion());
        c.setReciboMostrarTelefono(datos.reciboMostrarTelefono());
        c.setReciboMostrarCliente(datos.reciboMostrarCliente());
        // La frase y el color solo cambian si vienen en el formulario.
        if (datos.frase() != null) {
            c.setFrase(datos.frase().trim());
        }
        if (datos.colorPrincipal() != null) {
            c.setColorPrincipal(datos.colorPrincipal().toUpperCase());
        }
        return aDto(c);
    }

    /** Logo para fondo claro (admin, recibos, inicio de sesion). Se guarda en la base de datos. */
    @Transactional
    public void guardarLogo(MultipartFile archivo) throws IOException {
        byte[] datos = archivo.getBytes();
        String tipo = ImagenValida.tipo(datos);
        Configuracion c = obtener();
        c.setLogo(datos);
        c.setLogoContentType(tipo);
    }

    /** Logo blanco para el encabezado del catalogo. Se guarda en Cloudinary. */
    @Transactional
    public void guardarLogoBlanco(MultipartFile archivo) throws IOException {
        Configuracion c = obtener();
        ImagenesNube.Subida subida = subirMarca(archivo);
        String anterior = c.getLogoBlancoPublicId();
        c.setLogoBlanco(subida.url(), subida.publicId());
        nube.borrar(anterior);
    }

    /** Icono cuadrado (pestaña del navegador y productos sin foto). Se guarda en Cloudinary. */
    @Transactional
    public void guardarIcono(MultipartFile archivo) throws IOException {
        Configuracion c = obtener();
        ImagenesNube.Subida subida = subirMarca(archivo);
        String anterior = c.getIconoPublicId();
        c.setIcono(subida.url(), subida.publicId());
        nube.borrar(anterior);
    }

    private ImagenesNube.Subida subirMarca(MultipartFile archivo) throws IOException {
        if (!nube.activa()) {
            throw new NegocioException("Para subir logos hace falta configurar Cloudinary (CLOUDINARY_URL).");
        }
        byte[] datos = archivo.getBytes();
        return nube.subir(datos, ImagenValida.tipo(datos), "marca");
    }

    // ---------- Politicas ----------

    @Transactional(readOnly = true)
    public List<PoliticaDto> politicas() {
        return politicas.findAllByOrderByOrdenAscIdAsc().stream()
                .map((p) -> new PoliticaDto(p.getTitulo(), p.getTexto())).toList();
    }

    /** Reemplaza todas las politicas por la lista recibida, en ese orden. */
    @Transactional
    public List<PoliticaDto> guardarPoliticas(List<PoliticaDto> lista) {
        if (lista == null || lista.contains(null)) {
            throw new NegocioException("La lista de políticas no es válida.");
        }
        if (lista.size() > 30) {
            throw new NegocioException("Son demasiadas políticas (máximo 30).");
        }
        politicas.deleteAllInBatch();
        List<Politica> nuevas = new ArrayList<>();
        for (PoliticaDto p : lista) {
            if (p.titulo() == null || p.titulo().isBlank()) {
                throw new NegocioException("Cada política necesita un título.");
            }
            if (p.titulo().length() > 150 || (p.texto() != null && p.texto().length() > 30000)) {
                throw new NegocioException("La política «" + p.titulo().trim() + "» es demasiado larga.");
            }
            nuevas.add(new Politica(nuevas.size(), p.titulo().trim(), p.texto() == null ? "" : p.texto().trim()));
        }
        politicas.saveAll(nuevas);
        return politicas();
    }

    // ---------- Lo que ve el publico ----------

    @Transactional
    public MarcaDto marca() {
        Configuracion c = obtener();
        return new MarcaDto(c.getNombreNegocio(), c.getFrase(), c.getColorPrincipal(), c.logoParaMostrar(),
                c.getLogoBlancoUrl(), c.getIconoUrl());
    }

    @Transactional
    public NegocioPublicoDto negocioPublico() {
        Configuracion c = obtener();
        return new NegocioPublicoDto(c.getNombreNegocio(), c.getTelefono(), c.getWhatsapp(), c.getDireccion(),
                c.getCorreo(), c.getHorarios(), c.getInstagram(), c.getFacebook(), c.getTiktok(),
                c.getCostoDomicilio(), c.getLogoContentType() != null, c.getEnvioGratisDesde(),
                c.getFrase(), c.getColorPrincipal(), c.logoParaMostrar(), c.getLogoBlancoUrl(), c.getIconoUrl());
    }

    private ConfiguracionDto aDto(Configuracion c) {
        return new ConfiguracionDto(c.getNombreNegocio(), c.getTelefono(), c.getWhatsapp(), c.getDireccion(),
                c.getCorreo(), c.getHorarios(), c.getInstagram(), c.getFacebook(), c.getTiktok(),
                c.getPorcentajeIncremento(), c.getCostoDomicilio(), c.isCatalogoHabilitado(),
                c.isMostrarAgotados(), c.getNotasRecibo(), c.isReciboMostrarLogo(), c.isReciboMostrarDireccion(),
                c.isReciboMostrarTelefono(), c.isReciboMostrarCliente(), c.getLogoContentType() != null,
                c.getMetaVentasMes(), c.getMetaUtilidadMes(), c.getEnvioGratisDesde(),
                c.getFrase(), c.getColorPrincipal(), c.logoParaMostrar(), c.getLogoBlancoUrl(), c.getIconoUrl(),
                c.getDatosPago());
    }

    /** Deja solo los digitos y agrega el indicativo de Colombia (57) si hace falta. */
    public static String telefonoWhatsapp(String telefono) {
        if (telefono == null) {
            return "";
        }
        String digitos = telefono.replaceAll("\\D", "");
        return digitos.length() == 10 ? "57" + digitos : digitos;
    }
}
