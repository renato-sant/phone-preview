<p align="center">
  <img src="build/icon.png" width="128" alt="Phone Preview">
</p>

<h1 align="center">Phone Preview</h1>

<p align="center">
  Uma janela em formato de celular para acompanhar o seu app em desenvolvimento,<br>
  ao lado do editor ou do terminal. Como um live server, mas com moldura de aparelho.
</p>

---

Aponte o Phone Preview para o seu dev server (`http://localhost:5173`, `:3000`, `:8000`…) e veja o app dentro de um celular de verdade: com recorte de câmera, barra de status, teclado virtual e cursor de toque. O recarregamento é o do próprio servidor (HMR, live reload, etc.).

## Recursos

- **Dispositivos prontos:** iPhone SE, iPhone 15/16, iPhone 15 Pro Max, Pixel 8, Galaxy S23, Galaxy Fold (fechado), iPad mini e tamanho **Custom** (largura × altura). Troca rápida pelo painel ou por atalho.
- **Visual fiel por aparelho:** Dynamic Island nos iPhones recentes, furo de câmera simples nos Androids, cantos arredondados específicos e barra de status (hora, sinal, wi-fi e bateria) cuja cor acompanha o topo da página.
- **Dois modos de exibição:**
  - **Janela:** janela normal do Windows com fundo discreto. Redimensionável, com encaixe nativo (arrastar para a borda, `Win + ←/→`). O celular se ajusta ao tamanho da janela.
  - **Flutuante:** fundo transparente, só o celular na tela, sempre no topo.
- **Teclado virtual** estilo iOS ou Android conforme o aparelho, com layout pelo tipo do campo (texto, e-mail, URL, número, telefone).
- **Cursor de toque** e emulação de eventos de toque com o mouse.
- **Rotação** (retrato/paisagem), **recarga automática** quando o servidor cai, barra de progresso de carregamento e **DevTools** da página.
- **Lembra de tudo:** URL, dispositivo, modo, tamanho e posição da janela.

## Instalação

### Windows (instalador)

Gere o instalador e execute-o. Ele instala só para o seu usuário (sem pedir administrador) e cria o atalho na Área de Trabalho e no Menu Iniciar:

```bash
npm install
npm run dist
# execute dist/Phone Preview Setup *.exe
```

### A partir do código-fonte

```bash
git clone <url-do-repositorio>
cd phone-preview
npm install
npm start
```

Na **primeira execução** (no Windows) o app cria sozinho os atalhos **Phone Preview** na Área de Trabalho e no Menu Iniciar. Para recriá-los, apague `shortcutsDone` do arquivo `%APPDATA%\phone-preview\config.json`.

Requisitos: [Node.js](https://nodejs.org) 18 ou superior.

## Uso

```bash
npm start -- http://localhost:5173 --device pixel-8
npm start -- --float          # abre direto no modo flutuante
```

Também funciona via `npx phone-preview <url>` quando o pacote está instalado.

Dispositivos aceitos em `--device`: `iphone-se`, `iphone-15`, `iphone-15-pro-max`, `pixel-8`, `galaxy-s23`, `galaxy-fold`, `ipad-mini`, `custom`.

Clique no botão com o nome do aparelho, na parte de cima, para abrir o painel: lista de dispositivos, tamanho, girar, modo de exibição, recarregar, sempre no topo e DevTools.

### Atalhos

| Atalho | Ação |
| --- | --- |
| `Ctrl + 1…8` | Escolher o dispositivo pela posição na lista |
| `Ctrl + Tab` | Próximo dispositivo |
| `Ctrl + Shift + R` | Girar (retrato/paisagem) |
| `F5` | Recarregar |
| `F12` | DevTools da página |
| `Esc` | Fechar o painel |

## Segurança

- A página do seu app roda em um `<webview>` isolado (`sandbox`, sem `nodeIntegration`, `contextIsolation` ativo).
- Abre automaticamente apenas `localhost`, `127.0.0.1` e redes privadas (`192.168.x`, `10.x`) na carga inicial; links que abrem em nova janela vão para o navegador padrão.
- O app não envia dados para a internet.

## Limitações

- Não é um emulador: usa o motor do Chromium com o user-agent do aparelho. Safari/WebKit de verdade e recursos nativos do celular não existem aqui.
- A janela transparente (modo flutuante) não pode ser redimensionada nem encaixada pelo Windows; use o modo Janela para isso.
- Barra de status, sinal e bateria são apenas desenho. A área segura (`env(safe-area-inset-*)`) da página continua sendo 0.
- Atalhos automáticos de instalação só no Windows. Em macOS e Linux, use `npm start`.

## Ícones

O ícone fica em `build/icon.svg`. Para regenerar `icon.png` e `icon.ico`:

```bash
npm run icons
```

## Licença

[MIT](LICENSE)
