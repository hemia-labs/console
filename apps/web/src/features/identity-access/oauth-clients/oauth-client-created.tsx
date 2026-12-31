"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { Check } from "lucide-react";
import { Button } from "@/components/zuno/button";
import { Card } from "@/components/zuno/card";
import { OAuthClientConnection } from "./oauth-client-connection";
import { OneTimeSecretPanel } from "./one-time-secret-panel";
import type { OAuthClientSecretResult } from "./types";

export function OAuthClientCreated({
  client,
  returnHref,
}: {
  client: OAuthClientSecretResult;
  returnHref: string;
}) {
  const result = useRef<HTMLDivElement>(null);
  useEffect(() => {
    result.current?.focus();
    result.current?.scrollIntoView({ block: "start" });
  }, []);
  return (
    <div
      ref={result}
      tabIndex={-1}
      className="space-y-5"
      role="status"
      aria-live="polite"
    >
      {client.clientSecret ? (
        <OneTimeSecretPanel
          returnHref={returnHref}
          secret={{
            title: "Cliente OAuth creado",
            clientId: client.clientId,
            clientSecret: client.clientSecret,
            audience: client.audience,
            status: client.status,
            type: client.type,
          }}
        />
      ) : (
        <Card className="space-y-4 p-5">
          <h2 className="flex items-center gap-2 text-lg font-semibold">
            <Check className="size-5 text-zuno-success" aria-hidden="true" />
            Cliente OAuth creado
          </h2>
          <p className="text-sm text-muted-foreground">
            Tu aplicación utiliza PKCE y no necesita un secreto.
          </p>
          <dl>
            <dt className="text-sm font-medium">ID del cliente</dt>
            <dd className="mt-1 select-all break-all rounded-md bg-muted p-3 font-mono text-sm">
              {client.clientId}
            </dd>
          </dl>
          <Button className="h-10" render={<Link href={returnHref} />}>
            Finalizar
          </Button>
        </Card>
      )}
      <OAuthClientConnection client={client} />
      <Card className="space-y-4 p-5">
        <h2 className="text-base font-semibold">Conecta tu aplicación</h2>
        <ol className="list-decimal space-y-2 pl-5 text-sm text-muted-foreground">
          <li>
            Configura el ID del cliente en tu aplicación.
            {client.clientSecret
              ? " Guarda el secreto únicamente en las variables de entorno de tu backend; nunca en el navegador."
              : " Usa el flujo de código de autorización con PKCE."}
          </li>
          <li>
            {client.grantTypes?.includes("client_credentials")
              ? "Solicita un token indicando la API de destino (resource) y los permisos que seleccionaste."
              : "Configura las URLs de retorno exactamente como las registraste y solicita los permisos autorizados."}
          </li>
          <li>
            Prueba la conexión desde tu aplicación. Crear el cliente registra su
            configuración; la integración se comprueba al usarlo.
          </li>
        </ol>
        {client.id && (
          <Button
            className="h-10"
            variant="outline"
            render={
              <Link href={`${returnHref}/${encodeURIComponent(client.id)}`} />
            }
          >
            Ver configuración del cliente
          </Button>
        )}
      </Card>
    </div>
  );
}
