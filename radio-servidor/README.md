# Servidor da Berlin FM (Icecast)

Precisa de um servidor (VPS) com domínio e HTTPS. O site não distribui o áudio.

1. Instale: `sudo apt install icecast2 caddy`
2. Em `/etc/icecast2/icecast.xml`, troque **todas** as senhas e, dentro de `listen-socket`,
   use `<bind-address>127.0.0.1</bind-address>` se o DJ transmitir pelo domínio abaixo.
3. Em `/etc/caddy/Caddyfile` (o Caddy cuida do HTTPS):

       radio.seudominio.com {
           reverse_proxy 127.0.0.1:8000
       }

4. `sudo systemctl restart icecast2 caddy`
5. No site, crie o Secret `BERLIN_FM_STREAM_URL=https://radio.seudominio.com/live`.

## Transmitir com BUTT

O BUTT precisa alcançar a porta do Icecast. Sem expor a porta 8000, abra um túnel SSH:
`ssh -L 8000:127.0.0.1:8000 usuario@seu-servidor`

Em Settings: Add server → tipo Icecast, endereço `127.0.0.1`, porta `8000`,
mount `live`, usuário `source`, senha de transmissão. Formato MP3, 128 kbps.
Em Stream info: nome = nome do DJ; descrição = nome do programa. Clique em play.

A senha de transmissão vale para quem a tiver: suspender um DJ no site **não** o bloqueia
no Icecast. Ao suspender alguém, troque a senha.
