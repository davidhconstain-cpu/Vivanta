package com.vivanet.beautystock.service;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.math.BigDecimal;
import java.nio.ByteBuffer;
import java.nio.charset.CharacterCodingException;
import java.nio.charset.Charset;
import java.nio.charset.CodingErrorAction;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;

import javax.xml.stream.XMLInputFactory;
import javax.xml.stream.XMLStreamConstants;
import javax.xml.stream.XMLStreamException;
import javax.xml.stream.XMLStreamReader;

/**
 * Lee la primera hoja de un Excel (.xlsx) o un archivo .csv y devuelve sus filas como texto.
 *
 * Sin librerias externas: un .xlsx es un .zip con XML adentro (ver Excel.java, que hace lo contrario).
 * Se protege contra archivos tramposos: no acepta DTD/entidades externas en el XML y no descomprime
 * mas de 30 MB ni mas de 5.000 filas.
 */
public final class LectorTabla {

    /** Una fila del archivo: su numero (como lo ve el usuario en Excel) y el texto de cada columna. */
    public record Fila(int numero, List<String> celdas) {

        public String celda(int columna) {
            return columna >= 0 && columna < celdas.size() ? celdas.get(columna) : "";
        }

        public boolean vacia() {
            return celdas.stream().allMatch(String::isBlank);
        }
    }

    public static final int MAX_FILAS = 5000;
    private static final long MAX_DESCOMPRIMIDO = 30L * 1024 * 1024;

    private LectorTabla() {
    }

    public static List<Fila> leer(String nombreArchivo, byte[] datos) {
        String nombre = nombreArchivo == null ? "" : nombreArchivo.toLowerCase();
        boolean esZip = datos.length > 3 && datos[0] == 'P' && datos[1] == 'K';
        if (esZip) {
            return leerXlsx(datos);
        }
        if (nombre.endsWith(".xls") || (datos.length > 3 && (datos[0] & 0xFF) == 0xD0 && (datos[1] & 0xFF) == 0xCF)) {
            throw new NegocioException("Ese es un Excel antiguo (.xls). En Excel usa «Guardar como» y elige «Libro de Excel (.xlsx)».");
        }
        if (nombre.endsWith(".csv") || nombre.endsWith(".txt") || nombre.isBlank()) {
            return leerCsv(datos);
        }
        throw new NegocioException("Sube la plantilla en Excel (.xlsx) o un archivo .csv.");
    }

    // ------------------------------------------------------------------ CSV

    private static List<Fila> leerCsv(byte[] datos) {
        String texto = decodificar(datos);
        if (texto.startsWith("﻿")) {
            texto = texto.substring(1);
        }
        String primera = texto.lines().filter(l -> !l.isBlank()).findFirst().orElse("");
        char separador = primera.indexOf(';') >= 0 ? ';' : primera.indexOf('\t') >= 0 ? '\t' : ',';
        List<Fila> filas = new ArrayList<>();
        List<String> actual = new ArrayList<>();
        StringBuilder celda = new StringBuilder();
        boolean entreComillas = false;
        int numero = 1;
        for (int i = 0; i < texto.length(); i++) {
            char ch = texto.charAt(i);
            if (entreComillas) {
                if (ch == '"' && i + 1 < texto.length() && texto.charAt(i + 1) == '"') {
                    celda.append('"');
                    i++;
                } else if (ch == '"') {
                    entreComillas = false;
                } else {
                    celda.append(ch);
                }
            } else if (ch == '"') {
                entreComillas = true;
            } else if (ch == separador) {
                actual.add(celda.toString().trim());
                celda.setLength(0);
            } else if (ch == '\n' || ch == '\r') {
                if (ch == '\r' && i + 1 < texto.length() && texto.charAt(i + 1) == '\n') {
                    i++;
                }
                actual.add(celda.toString().trim());
                celda.setLength(0);
                agregar(filas, numero++, actual);
                actual = new ArrayList<>();
            } else {
                celda.append(ch);
            }
        }
        if (celda.length() > 0 || !actual.isEmpty()) {
            actual.add(celda.toString().trim());
            agregar(filas, numero, actual);
        }
        return filas;
    }

    /** UTF-8 si el archivo lo es; si no, la codificacion de Windows con la que Excel guarda los .csv. */
    private static String decodificar(byte[] datos) {
        try {
            return StandardCharsets.UTF_8.newDecoder().onMalformedInput(CodingErrorAction.REPORT)
                    .onUnmappableCharacter(CodingErrorAction.REPORT).decode(ByteBuffer.wrap(datos)).toString();
        } catch (CharacterCodingException e) {
            return new String(datos, Charset.forName("windows-1252"));
        }
    }

    private static void agregar(List<Fila> filas, int numero, List<String> celdas) {
        if (filas.size() >= MAX_FILAS) {
            throw new NegocioException("El archivo tiene demasiadas filas (máximo " + MAX_FILAS + ").");
        }
        filas.add(new Fila(numero, celdas));
    }

    // ------------------------------------------------------------------ XLSX

    private static List<Fila> leerXlsx(byte[] datos) {
        Map<String, byte[]> partes = new HashMap<>();
        try (ZipInputStream zip = new ZipInputStream(new ByteArrayInputStream(datos))) {
            long total = 0;
            ZipEntry entrada;
            while ((entrada = zip.getNextEntry()) != null) {
                String ruta = entrada.getName();
                boolean interesa = ruta.equals("xl/workbook.xml") || ruta.equals("xl/_rels/workbook.xml.rels")
                        || ruta.equals("xl/sharedStrings.xml") || ruta.startsWith("xl/worksheets/sheet");
                if (!interesa) {
                    continue;
                }
                ByteArrayOutputStream salida = new ByteArrayOutputStream();
                byte[] buffer = new byte[8192];
                int n;
                while ((n = zip.read(buffer)) > 0) {
                    total += n;
                    if (total > MAX_DESCOMPRIMIDO) {
                        throw new NegocioException("El archivo es demasiado grande. Deja solo la hoja de la compra.");
                    }
                    salida.write(buffer, 0, n);
                }
                partes.put(ruta, salida.toByteArray());
            }
        } catch (IOException e) {
            throw new NegocioException("No se pudo abrir el archivo. ¿Es un Excel (.xlsx) válido?");
        }
        try {
            List<String> textos = partes.containsKey("xl/sharedStrings.xml")
                    ? textosCompartidos(partes.get("xl/sharedStrings.xml")) : List.of();
            byte[] hoja = partes.get(primeraHoja(partes));
            if (hoja == null) {
                throw new NegocioException("El archivo no tiene hojas. Usa la plantilla de compra.");
            }
            return filasDeHoja(hoja, textos);
        } catch (XMLStreamException e) {
            throw new NegocioException("No se pudo leer el archivo. ¿Es un Excel (.xlsx) válido?");
        }
    }

    /** Ruta de la primera hoja segun el orden del libro (el usuario pudo moverlas). */
    private static String primeraHoja(Map<String, byte[]> partes) throws XMLStreamException {
        String porDefecto = "xl/worksheets/sheet1.xml";
        byte[] libro = partes.get("xl/workbook.xml");
        byte[] relaciones = partes.get("xl/_rels/workbook.xml.rels");
        if (libro == null || relaciones == null) {
            return porDefecto;
        }
        String id = null;
        XMLStreamReader x = lector(libro);
        while (x.hasNext() && id == null) {
            if (x.next() == XMLStreamConstants.START_ELEMENT && x.getLocalName().equals("sheet")) {
                for (int i = 0; i < x.getAttributeCount(); i++) {
                    if (x.getAttributeLocalName(i).equals("id")) {
                        id = x.getAttributeValue(i);
                    }
                }
            }
        }
        if (id == null) {
            return porDefecto;
        }
        x = lector(relaciones);
        while (x.hasNext()) {
            if (x.next() == XMLStreamConstants.START_ELEMENT && x.getLocalName().equals("Relationship")
                    && id.equals(x.getAttributeValue(null, "Id"))) {
                String destino = x.getAttributeValue(null, "Target");
                if (destino == null) {
                    return porDefecto;
                }
                return destino.startsWith("/") ? destino.substring(1) : "xl/" + destino;
            }
        }
        return porDefecto;
    }

    private static List<String> textosCompartidos(byte[] xml) throws XMLStreamException {
        List<String> textos = new ArrayList<>();
        XMLStreamReader x = lector(xml);
        StringBuilder actual = null;
        boolean enFonetica = false;
        while (x.hasNext()) {
            int evento = x.next();
            if (evento == XMLStreamConstants.START_ELEMENT) {
                switch (x.getLocalName()) {
                    case "si" -> actual = new StringBuilder();
                    case "rPh" -> enFonetica = true;
                    case "t" -> {
                        String t = x.getElementText();
                        if (actual != null && !enFonetica) {
                            actual.append(t);
                        }
                    }
                    default -> { }
                }
            } else if (evento == XMLStreamConstants.END_ELEMENT) {
                if (x.getLocalName().equals("si") && actual != null) {
                    textos.add(actual.toString());
                    actual = null;
                } else if (x.getLocalName().equals("rPh")) {
                    enFonetica = false;
                }
            }
        }
        return textos;
    }

    private static List<Fila> filasDeHoja(byte[] xml, List<String> textos) throws XMLStreamException {
        List<Fila> filas = new ArrayList<>();
        XMLStreamReader x = lector(xml);
        List<String> celdas = null;
        int numeroFila = 0;
        int columna = 0;
        String tipo = null;
        StringBuilder valor = null;
        boolean enInline = false;
        while (x.hasNext()) {
            int evento = x.next();
            if (evento == XMLStreamConstants.START_ELEMENT) {
                switch (x.getLocalName()) {
                    case "row" -> {
                        String r = x.getAttributeValue(null, "r");
                        numeroFila = r != null ? Integer.parseInt(r) : numeroFila + 1;
                        celdas = new ArrayList<>();
                        columna = 0;
                    }
                    case "c" -> {
                        String ref = x.getAttributeValue(null, "r");
                        if (ref != null) {
                            columna = indiceColumna(ref);
                        }
                        tipo = x.getAttributeValue(null, "t");
                        valor = new StringBuilder();
                    }
                    case "is" -> enInline = true;
                    case "rPh" -> enInline = false;
                    case "v" -> {
                        if (valor != null) {
                            valor.append(x.getElementText());
                        }
                    }
                    case "t" -> {
                        String t = x.getElementText();
                        if (valor != null && enInline) {
                            valor.append(t);
                        }
                    }
                    default -> { }
                }
            } else if (evento == XMLStreamConstants.END_ELEMENT) {
                switch (x.getLocalName()) {
                    case "c" -> {
                        if (celdas != null && valor != null) {
                            while (celdas.size() < columna) {
                                celdas.add("");
                            }
                            if (columna < 200) {
                                celdas.add(textoCelda(tipo, valor.toString(), textos).trim());
                            }
                        }
                        columna++;
                        valor = null;
                        enInline = false;
                    }
                    case "row" -> {
                        if (celdas != null) {
                            agregar(filas, numeroFila, celdas);
                        }
                        celdas = null;
                    }
                    default -> { }
                }
            }
        }
        return filas;
    }

    private static String textoCelda(String tipo, String valor, List<String> textos) {
        if ("s".equals(tipo)) {
            try {
                int i = Integer.parseInt(valor.trim());
                return i >= 0 && i < textos.size() ? textos.get(i) : "";
            } catch (NumberFormatException e) {
                return "";
            }
        }
        if (tipo == null || "n".equals(tipo)) {
            // Excel guarda 12 como "12" pero a veces como "12.0" o "1.2E1": se deja como numero entero si lo es.
            try {
                BigDecimal numero = new BigDecimal(valor.trim());
                BigDecimal sinCeros = numero.stripTrailingZeros();
                return sinCeros.scale() <= 0 ? sinCeros.toBigInteger().toString() : sinCeros.toPlainString();
            } catch (NumberFormatException e) {
                return valor;
            }
        }
        return valor;
    }

    /** "C7" -> 2 (columna C, contando desde 0). */
    private static int indiceColumna(String referencia) {
        int indice = 0;
        for (int i = 0; i < referencia.length() && Character.isLetter(referencia.charAt(i)); i++) {
            indice = indice * 26 + (Character.toUpperCase(referencia.charAt(i)) - 'A' + 1);
        }
        return Math.max(0, indice - 1);
    }

    private static XMLStreamReader lector(byte[] xml) throws XMLStreamException {
        XMLInputFactory fabrica = XMLInputFactory.newFactory();
        fabrica.setProperty(XMLInputFactory.SUPPORT_DTD, false);
        fabrica.setProperty(XMLInputFactory.IS_SUPPORTING_EXTERNAL_ENTITIES, false);
        InputStream entrada = new ByteArrayInputStream(xml);
        return fabrica.createXMLStreamReader(entrada);
    }
}
