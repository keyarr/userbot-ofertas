# userbot-ofertas

Monitora grupos do Telegram usando uma conta de usuário e encaminha mensagens que contêm palavras-chave para o seu chat privado através de um bot.

## Pré-requisitos

- Node.js 20 ou superior.
- Uma conta do Telegram para atuar como "userbot" (ela precisa ser membro dos grupos monitorados).
- Um aplicativo de API criado em [my.telegram.org/apps](https://my.telegram.org/apps) para obter `api_id` e `api_hash`.
- Um token de bot obtido com o [@BotFather](https://t.me/BotFather) no Telegram.

## Primeira execução

1. Instale as dependências:

   ```bash
   npm install
   ```

2. Copie o modelo de variáveis de ambiente e preencha os valores:

   ```bash
   cp .env.example .env
   ```

   - `TELEGRAM_API_ID` e `TELEGRAM_API_HASH`: do aplicativo criado em my.telegram.org/apps.
   - `TELEGRAM_BOT_TOKEN`: token fornecido pelo BotFather.
   - `USER_CHAT_ID`: deixe em branco na primeira execução; preencha com o ID obtido no passo 6 e reinicie.
   - `SESSION_FILE`: opcional, padrão `./session.txt`.
   - `TELEGRAM_SESSION`: opcional. Se preenchido, substitui o arquivo de sessão e não é gravado de volta.
   - `BOT_START_SECRET`: opcional. Se preenchido, exige `/start <segredo>` para reivindicar o destinatário na primeira execução (veja o passo 6).

3. Copie o modelo de configuração e ajuste grupos e palavras-chave:

   ```bash
   cp config.example.json config.json
   ```

4. Inicie o programa:

   ```bash
   npm start
   ```

5. Na primeira execução, informe o telefone da conta (com `+55`), o código recebido no Telegram e, se houver, a senha de verificação em duas etapas. A sessão autorizada é salva em `SESSION_FILE` para que os próximos starts não peçam login novamente.

6. Com o programa rodando, apenas o dono do bot deve enviar `/start` a ele (e apenas nesta primeira execução). O ID do primeiro `/start` válido é capturado e fixado como destinatário; qualquer `/start` posterior, inclusive de terceiros, jamais substitui esse destinatário: recebe apenas uma resposta informando o próprio ID. Copie o ID recebido para `USER_CHAT_ID` no `.env` e reinicie o programa. Antes disso, as notificações são ignoradas com um aviso no log, porque o bot ainda não sabe para onde enviá-las. Sem `BOT_START_SECRET`, qualquer pessoa que descubra o bot pode tentar ser a primeira a reivindicar o destinatário; para evitar isso, defina um segredo forte no `.env` antes do primeiro start e envie `/start <segredo>`. Um payload errado é recusado e não captura nada. Depois que `USER_CHAT_ID` estiver configurado no `.env`, o segredo não é necessário e nenhum `/start` altera o destinatário.

## Configuração (`config.json`)

| Campo | Tipo | Descrição |
| --- | --- | --- |
| `caseSensitive` | boolean | `true` para diferenciar maiúsculas de minúsculas ao buscar palavras-chave. Padrão efetivo: `false`. |
| `keywords` | string[] | Palavras ou frases procuradas como substring no texto da mensagem. Vazios e duplicatas são ignorados. |
| `chats` | string[] | Grupos monitorados. Use IDs numéricos (`-100...`) ou usernames (`@ofertasbr`). |

Exemplo:

```json
{
  "caseSensitive": false,
  "keywords": ["RTX 3050", "RX 7800 XT"],
  "chats": ["-1001234567890", "@ofertasbr"]
}
```

## Comandos

```bash
npm run verify   # checagem de sintaxe + testes
npm start        # inicia o monitoramento
```

## Segurança

- A sessão do Telegram (arquivo `session.txt` ou a variável `TELEGRAM_SESSION`) equivale a uma senha da conta. Nunca compartilhe nem commite.
- Nunca commite `.env`, `config.json` ou `session.txt`. Todos estão no `.gitignore`.
- O arquivo de sessão é gravado com permissão `0600` no Unix.
- `BOT_START_SECRET` também é segredo: use um valor longo e aleatório, nunca compartilhe e nunca o envie em logs. Ele aparece apenas no comando `/start <segredo>` enviado por você ao bot.

## Limitações

- A conta de usuário precisa ser membro de cada grupo monitorado, caso contrário o grupo é ignorado com um aviso no log.
- Links de mensagens em supergupos privados exigem que a conta seja membro para serem abertos.
- O Telegram impõe limites de envio (flood). As notificações são enviadas uma a uma, com intervalo de 1 segundo.
- A busca é por substring, sem correspondência de palavra inteira ou expressão regular. `caseSensitive` apenas altera a dobra de maiúsculas e minúsculas.

## Arquitetura

Um único processo Node executa o cliente de usuário (GramJS) e o bot (Telegraf). O cliente de usuário detecta mensagens novas nos grupos e chama o componente de entrega, que usa o bot para enviar a mensagem direta ao seu chat. O bot também responde ao comando `/start` com o seu chat ID.
