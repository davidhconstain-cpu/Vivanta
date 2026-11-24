package com.vivanet.beautystock.service;

/**
 * Revisa que un archivo subido sea de verdad una foto (PNG, JPG o WEBP) mirando sus primeros
 * bytes, sin creerle al navegador. Asi nadie puede subir una pagina web o un SVG con codigo
 * disfrazados de imagen.
 */
public final class ImagenValida {

    private ImagenValida() {
    }

    /** Devuelve el tipo real ("image/png", "image/jpeg" o "image/webp") o lanza un error claro. */
    public static String tipo(byte[] d) {
        if (d == null || d.length < 12) {
            throw new NegocioException("El archivo está vacío o no es una imagen.");
        }
        if ((d[0] & 0xFF) == 0x89 && d[1] == 'P' && d[2] == 'N' && d[3] == 'G') {
            return "image/png";
        }
        if ((d[0] & 0xFF) == 0xFF && (d[1] & 0xFF) == 0xD8 && (d[2] & 0xFF) == 0xFF) {
            return "image/jpeg";
        }
        if (d[0] == 'R' && d[1] == 'I' && d[2] == 'F' && d[3] == 'F' && d[8] == 'W' && d[9] == 'E' && d[10] == 'B' && d[11] == 'P') {
            return "image/webp";
        }
        throw new NegocioException("Solo se aceptan imágenes PNG, JPG o WEBP.");
    }
}
