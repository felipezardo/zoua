# Firebase

O projeto usa o **Realtime Database** (plano gratuito basta para uma mesa) só para: levar mensagens da sala, guardar imagens e áudios por pouco tempo e mostrar quem está conectado. Se o Firebase recusar ou não carregar, a sala cai sozinha para o MQTT público (menos confiável, sem imagens).

## Configurar

1. Em `js/rede/firebase-config.js`, coloque os dados do projeto (Console do Firebase > Configurações do projeto > Seus apps > Config). A chave de API do Firebase é pública por natureza; a proteção está nas regras.
2. Em Realtime Database > Regras, **acrescente** o bloco `um-anel` de [`firebase/regras-um-anel.json`](../firebase/regras-um-anel.json) dentro de `"rules"`, ao lado dos blocos que já existirem (não troque as regras de outros projetos).
3. Publique as regras. (O bloco `midia` é só validação de tamanho: GIFs e vídeos também funcionam sem ele.)

Os dados deste jogo ficam só em `um-anel/salas/<CÓDIGO>`.

## O que o app faz no banco

| Operação | Caminho | Observação |
|---|---|---|
| `push` + `remove` após 30 s | `msgs/<id>` | `{ t: texto cifrado, ts }` |
| `set` / `once('value')` | `imgs/<chave>` | `{ src: cifrado, c: 1, ts }` (até ~3 MB) |
| `set` / `once('value')` | `audio/<id>` | `{ b64: cifrado, c: 1, mime, ts }` (arquivo de até 5 MB) |
| `set` / `once('value')` | `midia/<chave>/p0…pN` e `midia/<chave>/meta` | GIF/vídeo em pedaços de 512 KB `{ b64: cifrado, ts }`; `meta` `{ n, tam, mime, c }` vai por último (até 15 MB) |
| `remove` | a sala inteira | ao encerrar, ou quando o Historiador conecta e a sala está vazia |
| `.info/connected` | (virtual) | estado da conexão |

## Privacidade

- Mensagens, imagens e áudios são cifrados com a chave da sala (AES-GCM); no banco só aparece texto cifrado.
- As regras não permitem listar salas: só entra quem sabe o código (8 caracteres, cerca de 10¹² combinações).
- Para barrar alguém de vez, crie uma sala com outro código.

## Limites do plano gratuito

100 conexões simultâneas, 1 GB armazenado e 10 GB de download por mês. Imagens de cena (até 1280 px), faixas de até 5 MB e GIFs/vídeos de até 15 MB cabem bem (cada jogador baixa o arquivo uma vez por cena); "Encerrar sala" libera o espaço.

## Testar sem o Firebase

`localStorage.setItem('um-anel-transporte','mqtt')` força o MQTT. Os testes automáticos trocam o banco por um simulado (`Nuvem.db`), então não precisam de internet.
