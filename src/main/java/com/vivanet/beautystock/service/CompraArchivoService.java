package com.vivanet.beautystock.service;

import java.io.IOException;
import java.text.Normalizer;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import com.vivanet.beautystock.dto.Dtos.ArchivoCompraDto;
import com.vivanet.beautystock.dto.Dtos.LineaArchivoCompraDto;
import com.vivanet.beautystock.dto.Dtos.ProductoDto;
import com.vivanet.beautystock.entity.Producto;
import com.vivanet.beautystock.repository.ProductoRepository;

/**
 * Compras desde un archivo: la plantilla para llenar, la lista de productos para cruzar codigos
 * y la lectura del archivo lleno.
 *
 * Leer el archivo NO registra la compra: solo devuelve las lineas para llenar el formulario de
 * "Entrada de mercancia". La compra se registra como siempre, despues de revisarla.
 */
@Service
public class CompraArchivoService {

    static final String COL_CODIGO = "Código";
    static final String COL_CANTIDAD = "Cantidad";
    static final String COL_COSTO = "Costo unitario (opcional)";
    static final String COL_DESCRIPCION = "Descripción (opcional)";
    private static final int MAX_CANTIDAD = 100_000;
    private static final long MAX_COSTO = 1_000_000_000L;
    private static final int MAX_ERRORES = 50;

    private final ProductoRepository productos;
    private final ProductoService productoService;

    public CompraArchivoService(ProductoRepository productos, ProductoService productoService) {
        this.productos = productos;
        this.productoService = productoService;
    }

    /** Plantilla vacia: una hoja para llenar y otra con las instrucciones. */
    public byte[] plantilla() {
        List<Object[]> compra = new ArrayList<>();
        compra.add(new Object[] { Excel.negrita(COL_CODIGO), Excel.negrita(COL_CANTIDAD),
                Excel.negrita(COL_COSTO), Excel.negrita(COL_DESCRIPCION) });
        List<Object[]> ayuda = new ArrayList<>();
        ayuda.add(new Object[] { Excel.negrita("Cómo llenar la plantilla de compra") });
        ayuda.add(new Object[] { "" });
        ayuda.add(new Object[] { "1. Llena la hoja «Compra»: una fila por producto, desde la fila 2. No cambies los títulos de la fila 1." });
        ayuda.add(new Object[] { "2. Código: el código interno (P-0001) o el código de la revista (Avon, Natura), tal como está en Inventario." });
        ayuda.add(new Object[] { "   Para conocer los códigos descarga «Lista de productos» en Entrada de mercancía." });
        ayuda.add(new Object[] { "3. Cantidad: unidades que llegaron (número entero mayor que 0)." });
        ayuda.add(new Object[] { "4. Costo unitario (opcional): lo que pagaste por cada unidad, sin puntos ni signo $." });
        ayuda.add(new Object[] { "   Si lo dejas vacío se usa el costo que ya tiene el producto." });
        ayuda.add(new Object[] { "5. Descripción (opcional): una nota para ti (por ejemplo el nombre del producto). No se guarda." });
        ayuda.add(new Object[] { "" });
        ayuda.add(new Object[] { "Luego, en Entrada de mercancía, usa «Subir archivo». Los productos llenan el formulario:" });
        ayuda.add(new Object[] { "revisa, completa proveedor y pago, y pulsa «Registrar compra». Subir el archivo no registra nada por sí solo." });
        ayuda.add(new Object[] { "Si un código no existe o una cantidad está mal, se te muestra la fila para corregirla." });
        return new Excel().hoja("Compra", compra).hoja("Instrucciones", ayuda).bytes();
    }

    /** Productos que se pueden comprar (activos y que no son sets), para cruzar codigos. */
    @Transactional(readOnly = true)
    public byte[] listaProductos() {
        List<Object[]> filas = new ArrayList<>();
        filas.add(new Object[] { Excel.negrita("Código"), Excel.negrita("Producto"), Excel.negrita("Marca"),
                Excel.negrita("Categoría"), Excel.negrita("Costo actual"), Excel.negrita("Existencias") });
        productoService.listar(null, null, true).stream()
                .filter(p -> !p.combo())
                .sorted(Comparator.comparing(ProductoDto::codigo, String.CASE_INSENSITIVE_ORDER))
                .forEach(p -> filas.add(new Object[] { p.codigo(), p.nombre(), vacio(p.marca()),
                        vacio(p.categoriaNombre()), p.costo(), p.existencias() }));
        return new Excel().hoja("Productos", filas).bytes();
    }

    /** Lee el archivo lleno y cruza cada codigo con los productos registrados. No guarda nada. */
    @Transactional(readOnly = true)
    public ArchivoCompraDto leer(MultipartFile archivo) throws IOException {
        if (archivo == null || archivo.isEmpty()) {
            throw new NegocioException("Selecciona el archivo de la compra.");
        }
        List<LectorTabla.Fila> filas = LectorTabla.leer(archivo.getOriginalFilename(), archivo.getBytes());

        // Encabezado: la primera fila con texto. Las columnas se buscan por su titulo.
        int inicio = 0;
        while (inicio < filas.size() && filas.get(inicio).vacia()) {
            inicio++;
        }
        if (inicio == filas.size()) {
            throw new NegocioException("El archivo está vacío. Llena la hoja «Compra» de la plantilla.");
        }
        List<String> titulos = filas.get(inicio).celdas();
        int colCodigo = buscarColumna(titulos, "codigo");
        int colCantidad = buscarColumna(titulos, "cantidad");
        int colCosto = buscarColumna(titulos, "costo");
        int colDescripcion = buscarColumna(titulos, "descripcion");
        if (colCodigo < 0 || colCantidad < 0) {
            throw new NegocioException("No encontré las columnas «Código» y «Cantidad» en la primera fila. "
                    + "Descarga la plantilla y no cambies los títulos.");
        }

        Map<String, Producto> porCodigo = new HashMap<>();
        Map<String, List<Producto>> porRevista = new HashMap<>();
        Map<String, List<Producto>> sinCeros = new HashMap<>();
        Map<String, List<Producto>> revistaSinCeros = new HashMap<>();
        for (Producto p : productos.findAll()) {
            porCodigo.put(clave(p.getCodigo()), p);
            if (p.getCodigoRevista() != null) {
                porRevista.computeIfAbsent(clave(p.getCodigoRevista()), k -> new ArrayList<>()).add(p);
                revistaSinCeros.computeIfAbsent(sinCerosIzquierda(clave(p.getCodigoRevista())), k -> new ArrayList<>()).add(p);
            }
            sinCeros.computeIfAbsent(sinCerosIzquierda(clave(p.getCodigo())), k -> new ArrayList<>()).add(p);
        }

        // Mismo producto y mismo costo en varias filas: se suman en una sola linea.
        Map<String, LineaArchivoCompraDto> lineas = new LinkedHashMap<>();
        List<String> errores = new ArrayList<>();
        int leidas = 0;
        for (int i = inicio + 1; i < filas.size(); i++) {
            LectorTabla.Fila fila = filas.get(i);
            if (fila.vacia()) {
                continue;
            }
            leidas++;
            String codigo = fila.celda(colCodigo).trim();
            String textoCantidad = fila.celda(colCantidad).trim();
            String textoCosto = colCosto >= 0 ? fila.celda(colCosto).trim() : "";
            String descripcion = colDescripcion >= 0 ? recortar(fila.celda(colDescripcion).trim(), 200) : "";
            String donde = "Fila " + fila.numero() + (codigo.isEmpty() ? "" : " (" + recortar(codigo, 40) + ")") + ": ";

            if (codigo.isEmpty()) {
                errores.add(donde + "falta el código.");
                continue;
            }
            Producto p = porCodigo.get(clave(codigo));
            if (p == null) {
                // Con el cero escrito el codigo es exacto. Sin cero, Excel pudo quitarlo (06187 -> 6187):
                // se buscan los dos y, si hay mas de un producto, se avisa en vez de escoger uno.
                List<Producto> deRevista = codigo.startsWith("0") && porRevista.containsKey(clave(codigo))
                        ? porRevista.get(clave(codigo))
                        : revistaSinCeros.getOrDefault(sinCerosIzquierda(clave(codigo)), List.of());
                if (deRevista.size() > 1) {
                    errores.add(donde + "ese código de revista lo tienen " + deRevista.size()
                            + " productos. Usa el código interno (P-0000).");
                    continue;
                }
                p = deRevista.isEmpty() ? null : deRevista.get(0);
            }
            if (p == null) {
                // Excel suele quitar los ceros de la izquierda (007 -> 7): se intenta sin ellos.
                List<Producto> parecidos = sinCeros.getOrDefault(sinCerosIzquierda(clave(codigo)), List.of());
                p = parecidos.size() == 1 ? parecidos.get(0) : null;
            }
            if (p == null) {
                errores.add(donde + "ese código no está registrado en Inventario.");
                continue;
            }
            if (p.isCombo()) {
                errores.add(donde + "«" + p.getNombre() + "» es un set: registra los productos que incluye.");
                continue;
            }
            if (!p.isActivo() && !p.porActivar()) {
                errores.add(donde + "«" + p.getNombre() + "» está inactivo. Actívalo en Inventario para comprarlo.");
                continue;
            }
            Long cantidad = entero(textoCantidad);
            if (cantidad == null || cantidad < 1 || cantidad > MAX_CANTIDAD) {
                errores.add(donde + (textoCantidad.isEmpty() ? "falta la cantidad."
                        : "la cantidad «" + recortar(textoCantidad, 20) + "» no es válida (número entero mayor que 0)."));
                continue;
            }
            long costo = p.getCosto();
            boolean costoDelArchivo = false;
            if (!textoCosto.isEmpty()) {
                Long leido = entero(textoCosto);
                if (leido == null || leido < 0 || leido > MAX_COSTO) {
                    errores.add(donde + "el costo «" + recortar(textoCosto, 20) + "» no es válido (solo números, sin decimales).");
                    continue;
                }
                costo = leido;
                costoDelArchivo = true;
            }
            String llave = p.getId() + "|" + costo;
            LineaArchivoCompraDto previa = lineas.get(llave);
            if (previa != null) {
                long suma = (long) previa.cantidad() + cantidad;
                if (suma > MAX_CANTIDAD) {
                    errores.add(donde + "la cantidad total de este producto pasa de " + MAX_CANTIDAD + ".");
                    continue;
                }
                String notas = previa.descripcion().isEmpty() ? descripcion
                        : descripcion.isEmpty() || previa.descripcion().equals(descripcion) ? previa.descripcion()
                        : recortar(previa.descripcion() + " / " + descripcion, 200);
                lineas.put(llave, new LineaArchivoCompraDto(previa.fila(), p.getId(), p.getCodigo(), p.getNombre(),
                        (int) suma, costo, previa.costoDelArchivo() || costoDelArchivo, notas));
            } else {
                lineas.put(llave, new LineaArchivoCompraDto(fila.numero(), p.getId(), p.getCodigo(), p.getNombre(),
                        cantidad.intValue(), costo, costoDelArchivo, descripcion));
            }
        }
        if (leidas == 0) {
            throw new NegocioException("El archivo no tiene productos: llena desde la fila 2 de la hoja «Compra».");
        }
        if (errores.size() > MAX_ERRORES) {
            int resto = errores.size() - MAX_ERRORES;
            errores = new ArrayList<>(errores.subList(0, MAX_ERRORES));
            errores.add("… y " + resto + " fila(s) más con errores.");
        }
        return new ArchivoCompraDto(new ArrayList<>(lineas.values()), errores, leidas);
    }

    /** Posicion de la columna cuyo titulo contiene la palabra (sin tildes ni mayusculas), o -1. */
    private static int buscarColumna(List<String> titulos, String palabra) {
        for (int i = 0; i < titulos.size(); i++) {
            if (normalizar(titulos.get(i)).contains(palabra)) {
                return i;
            }
        }
        return -1;
    }

    /**
     * Numero entero escrito como sea: "12", "12.0", "12.500", "$ 12,500". En pesos colombianos
     * el punto y la coma son separadores de miles, salvo un ",0"/".0" final que pone Excel.
     */
    static Long entero(String texto) {
        String t = texto.replace("$", "").replace(" ", "").replace(" ", "");
        t = t.replaceFirst("[.,]0+$", "");
        if (!t.matches("\\d{1,3}([.,]\\d{3})+|\\d+")) {
            return null;
        }
        t = t.replace(".", "").replace(",", "");
        if (t.length() > 12) {
            return null;
        }
        return Long.parseLong(t);
    }

    private static String clave(String codigo) {
        return codigo == null ? "" : codigo.trim().toUpperCase(Locale.ROOT);
    }

    private static String sinCerosIzquierda(String codigo) {
        String s = codigo.replaceFirst("^0+(?=.)", "");
        return s;
    }

    private static String normalizar(String texto) {
        return Normalizer.normalize(texto == null ? "" : texto, Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "").toLowerCase(Locale.ROOT);
    }

    private static String recortar(String texto, int maximo) {
        return texto.length() > maximo ? texto.substring(0, maximo) + "…" : texto;
    }

    private static String vacio(String texto) {
        return texto == null ? "" : texto;
    }
}
