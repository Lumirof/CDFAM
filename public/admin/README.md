# Área do administrador — Notícias (`public/admin/`)

Tudo que é do administrador fica nesta pasta. O site público não conhece o admin, exceto por **uma** exceção:
se existe login (token) no navegador, `js/pages/noticias.js` manda para `admin/pages/noticias.html` e `js/pages/nossa-agenda.js` manda para `admin/pages/agenda.html`.

O backend (`src/`) **não foi alterado**: o admin usa só rotas que já existem.

| Arquivo | Para que serve |
|---|---|
| `pages/login.html` + `js/login.js` + `css/login.css` | Login. Depois de logar vai para `pages/noticias.html` |
| `pages/noticias.html` + `js/noticias-admin.js` + `css/noticias.css` | Notícias do admin: só publicadas, com destaque e botões Editar e Arquivar; card de adicionar; popups de Rascunhos e Arquivados (data de atualização em cada item, ordem do mais recente ao mais antigo, busca quando há 6 ou mais itens, e um lápis que abre a tela de edição). Sem login válido volta para o login |
| `pages/nova-noticia.html` + `js/noticia-form.js` + `css/noticias-admin.css` | Formulário "Adicionar notícia" |
| `pages/editar-noticia.html` (usa o mesmo `js/noticia-form.js` e css) | Tela de edição (`?id=`): preenche o formulário com a notícia; **Publicar** ou **Rascunho**. É assim que rascunhos e arquivadas voltam a ser publicados |
| `pages/agenda.html` + `js/agenda-admin.js` + `css/agenda-admin.css` | Agenda do admin (usa o calendário de `css/pages/nossa-agenda.css`): só eventos; botão **Editar** liga o modo edição (lápis e arquivar em cada evento); **Adicionar novo** abre o formulário já no dia selecionado |
| `pages/novo-evento.html` e `pages/editar-evento.html` + `js/evento-form.js` | Formulário de evento (mesmo script nas duas telas; editar usa `?id=`). Ao salvar volta para a agenda no dia do evento |
| `pages/noticia-publicada.html` + `js/noticia-publicada.js` + `css/noticia-publicada.css` | Tela "Notícia publicada com sucesso!" |
| `js/api-admin.js` | `apiAdmin()`: igual ao `apiRequest()`, mas envia o token do administrador |
| `js/menu-admin.js` + `css/menu-admin.css` | Ícone de usuário com o botão "Sair" no cabeçalho |

## Rotas da API usadas

| Para quê | Rota |
|---|---|
| Conferir o login e pegar o nome dos autores | `GET /api/admin/administradores` |
| Listar notícias (por status) / abrir uma | `GET /api/admin/noticias` · `GET /api/admin/noticias/:id` |
| Criar notícia | `POST /api/admin/noticias` (JSON) |
| Arquivar (tela principal) | `PUT /api/admin/noticias/:id` com `{ "status": "arquivada" }` |
| Salvar edição / publicar de novo | `PUT /api/admin/noticias/:id` com os campos do formulário + `status` |
| Miniaturas dos cards, imagens da notícia | `GET /api/admin/noticia-imagem` · `POST /api/admin/noticia-imagem` |
| Trocar imagens na edição | `POST` das novas e `DELETE /api/admin/noticia-imagem/:id` das antigas |
| Desfazer notícia nova se uma imagem falhar | `DELETE /api/admin/noticias/:id` |
| Categorias do formulário | `GET /api/categorias` |
| Eventos da agenda (listar / abrir) | `GET /api/admin/evento?status=publicada&limite=50&pagina=N` · `GET /api/admin/evento/:id` |
| Criar / salvar evento | `POST /api/admin/evento` · `PUT /api/admin/evento/:id` |
| Arquivar evento | `PUT /api/admin/evento/:id` com `{ "status": "arquivada" }` |
| Categorias do formulário de evento | `GET /api/evento-categoria` |

As imagens são informadas por **endereço** (URL ou caminho como `/assets/foto.jpg`), porque a API não recebe arquivos.
