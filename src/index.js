function json(data, status = 200, headers = {}) {
    return Response.json(data, {
        status,
        headers: {
            "Cache-Control": "no-store",
            ...headers
        }
    });
}

export default {
    async fetch(request, env) {
        const url = new URL(request.url);

        if (url.pathname !== "/api/depuracion") {
            return env.ASSETS.fetch(request);
        }

        if (request.method !== "GET") {
            return json(
                { error: "Método no permitido" },
                405,
                { Allow: "GET" }
            );
        }

        if (!env.DROPBOX_JSON_URL?.trim()) {
            return json(
                { error: "Falta configurar la fuente de datos." },
                503
            );
        }

        try {
            const origen = new URL(env.DROPBOX_JSON_URL.trim());
            origen.searchParams.set("dl", "1");

            const respuesta = await fetch(origen, {
                redirect: "follow",
                headers: {
                    Accept: "application/json",
                    "Cache-Control": "no-cache"
                }
            });

            if (!respuesta.ok) {
                throw new Error("Dropbox no devolvió el archivo.");
            }

            const datos = await respuesta.json();
            const listas = ["choferes", "matriculas", "empresas"];

            if (!listas.every(clave => Array.isArray(datos?.[clave]))) {
                throw new Error("El archivo tiene una estructura inesperada.");
            }

            return json(datos);

        } catch {
            return json(
                { error: "No se pudo leer el JSON de Dropbox." },
                502
            );
        }
    }
};
