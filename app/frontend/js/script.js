
"use strict";

const APP_CONFIG = {
    API_BASE_URL: "http://127.0.0.1:8000",
    ENDPOINTS: {
        login: "/auth/login",
        equipamentos: "/equipamentos",
        estoque: "/estoque",
        emprestimos: "/emprestimos",
        usuarios: "/usuarios",
        cadastroequipamento: "/cadastroequipamento"
    }
};

const TOKEN_KEY = "token";
const USER_KEY = "usuario";

const obterToken = () => localStorage.getItem(TOKEN_KEY);

function obterUsuario() {
    try {
        return JSON.parse(localStorage.getItem(USER_KEY) || "null");
    } catch {
        return null;
    }
}

// VERIFICAR ADMINISTRADOR

function usuarioEhAdmin() {
    const usuario = obterUsuario();
    return usuario?.perfil === "ADMIN";
}

// MENSAGENS

function mostrarMensagem(elemento, mensagem, erro = true) {
    if (!elemento) {
        alert(mensagem);
        return;
    }

    elemento.textContent = mensagem;
    elemento.style.color = erro ? "#dc2626" : "#15803d";
}

// LOGIN E APLICAÇÃO

function mostrarLogin() {
    document.getElementById("login-screen")?.classList.remove("hidden");
    document.getElementById("app-screen")?.classList.add("hidden");
}

function mostrarAplicacao() {
    document.getElementById("login-screen")?.classList.add("hidden");
    document.getElementById("app-screen")?.classList.remove("hidden");
}

// REQUISIÇÕES À API

async function requisicaoAPI(endpoint, opcoes = {}) {
    const cabecalhos = { ...(opcoes.headers || {}) };
    const token = obterToken();

    if (token) {
        cabecalhos.Authorization = `Bearer ${token}`;
    }

    if (opcoes.body && !(opcoes.body instanceof FormData)) {
        cabecalhos["Content-Type"] = "application/json";
    }

    const resposta = await fetch(
        `${APP_CONFIG.API_BASE_URL}${endpoint}`,
        {
            ...opcoes,
            headers: cabecalhos
        }
    );

    const texto = await resposta.text();

    let dados = null;

    if (texto.trim()) {
        try {
            dados = JSON.parse(texto);
        } catch {
            dados = texto;
        }
    }

    console.log("API:", endpoint);
    console.log("Status HTTP:", resposta.status);
    console.log("Resposta da API:", dados);

    if (!resposta.ok) {
        if (resposta.status === 401) {
            localStorage.removeItem(TOKEN_KEY);
            localStorage.removeItem(USER_KEY);
        }

        let mensagem =
            dados?.detail ||
            dados?.message ||
            `Erro HTTP ${resposta.status}`;

        if (Array.isArray(mensagem)) {
            mensagem = mensagem.map(item => item.msg).join(", ");
        }

        throw new Error(mensagem);
    }

    return dados;
}

// LOGIN

async function fazerLogin(evento) {
    evento.preventDefault();

    const email = document.getElementById("email")?.value.trim();
    const senha = document.getElementById("senha")?.value;
    const mensagem = document.getElementById("login-message");
    const formulario = document.getElementById("login-form");
    const botao = formulario?.querySelector('button[type="submit"]');

    if (!email || !senha) {
        mostrarMensagem(mensagem, "Informe o e-mail e a senha.");
        return;
    }

    if (botao) {
        botao.disabled = true;
        botao.textContent = "Entrando...";
    }

    try {
        const resposta = await requisicaoAPI(
            APP_CONFIG.ENDPOINTS.login,
            {
                method: "POST",
                body: JSON.stringify({
                    email: email,
                    senha: senha
                })
            }
        );

        console.log("Resposta do login:", resposta);
        console.log("Token recebido:", Boolean(resposta?.access_token));
        console.log("Perfil recebido:", resposta?.perfil);

        if (!resposta || typeof resposta !== "object") {
            throw new Error(
                "A API retornou uma resposta vazia ou inválida. Verifique a rota de login."
            );
        }

        if (!resposta.access_token) {
            throw new Error(
                "A API não retornou o access_token. Verifique o retorno da função fazer_login."
            );
        }

        if (!resposta.perfil) {
            throw new Error(
                "O login não retornou o perfil do usuário."
            );
        }

        localStorage.setItem(TOKEN_KEY, resposta.access_token);

        localStorage.setItem(
            USER_KEY,
            JSON.stringify({
                email: email,
                perfil: resposta.perfil
            })
        );

        window.location.href = "/frontend/dashboard.html";

    } catch (erro) {
        console.error("Erro no login:", erro);

        mostrarMensagem(
            mensagem,
            `Não foi possível entrar: ${erro.message}`
        );

    } finally {
        if (botao) {
            botao.disabled = false;
            botao.textContent = "Entrar";
        }
    }
}

// NAVEGAÇÃO

function configurarNavegacao() {
    // Navegação realizada pelos links dos arquivos HTML.
}

// FUNÇÕES AUXILIARES

function converterLista(dados) {
    if (Array.isArray(dados)) return dados;
    if (Array.isArray(dados?.items)) return dados.items;
    if (Array.isArray(dados?.data)) return dados.data;
    if (Array.isArray(dados?.resultados)) return dados.resultados;

    return [];
}

function preencherTabela(idTabela, registros, colunas) {
    const tabela = document.getElementById(idTabela);

    if (!tabela) {
        console.warn(`Tabela não encontrada: ${idTabela}`);
        return;
    }

    const tbody = tabela.querySelector("tbody") || tabela;
    tbody.innerHTML = "";

    if (!registros.length) {
        const linha = document.createElement("tr");
        const celula = document.createElement("td");

        celula.colSpan = colunas.length;
        celula.textContent = "Nenhum registro encontrado.";

        linha.appendChild(celula);
        tbody.appendChild(linha);
        return;
    }

    registros.forEach(registro => {
        const linha = document.createElement("tr");

        colunas.forEach(coluna => {
            const celula = document.createElement("td");
            const valor = registro[coluna];

            celula.textContent =
                valor === null || valor === undefined
                    ? "—"
                    : typeof valor === "object"
                        ? JSON.stringify(valor)
                        : String(valor);

            linha.appendChild(celula);
        });

        tbody.appendChild(linha);
    });
}

function atualizarContador(id, resultado) {
    const elemento = document.getElementById(id);

    if (!elemento) return;

    if (resultado.status === "fulfilled") {
        const dados = resultado.value;

        elemento.textContent = Array.isArray(dados)
            ? dados.length
            : dados?.total ?? "—";
    } else {
        elemento.textContent = "—";
        console.warn(resultado.reason);
    }
}

async function carregarLista(endpoint, idTabela, colunas) {
    try {
        const dados = await requisicaoAPI(endpoint);

        preencherTabela(
            idTabela,
            converterLista(dados),
            colunas
        );

    } catch (erro) {
        console.error(erro);
        mostrarErro(`Erro ao consultar dados: ${erro.message}`);
    }
}

function mostrarErro(mensagem) {
    console.error(mensagem);
    alert(mensagem);
}

// DASHBOARD

async function carregarDashboard() {
    const resultados = await Promise.allSettled([
        requisicaoAPI(APP_CONFIG.ENDPOINTS.equipamentos),
        requisicaoAPI(APP_CONFIG.ENDPOINTS.estoque),
        requisicaoAPI(APP_CONFIG.ENDPOINTS.emprestimos),
        requisicaoAPI(APP_CONFIG.ENDPOINTS.usuarios)
    ]);

    atualizarContador("total-equipamentos", resultados[0]);
    atualizarContador("total-estoque", resultados[1]);
    atualizarContador("total-emprestimos", resultados[2]);
    atualizarContador("total-usuarios", resultados[3]);
}

// EQUIPAMENTOS

async function carregarEquipamentos() {
    await carregarLista(
        APP_CONFIG.ENDPOINTS.equipamentos,
        "equipment-table",
        [
            "id_equipamento",
            "numero_serie",
            "nome",
            "descricao",
            "status_equipamento"
        ]
    );
}

// ESTOQUE

async function carregarEstoque() {
    await carregarLista(
        APP_CONFIG.ENDPOINTS.estoque,
        "stock-table",
        [
            "id_estoque",
            "id_equipamento",
            "quantidade",
            "disponivel"
        ]
    );
}

// EMPRÉSTIMOS

async function carregarEmprestimos() {
    await carregarLista(
        APP_CONFIG.ENDPOINTS.emprestimos,
        "loans-table",
        [
            "id_emprestimo",
            "id_usuario",
            "id_equipamento",
            "id_estoque",
            "data_emprestimo",
            "data_devolucao",
            "status_em"
        ]
    );
}

// USUÁRIOS

async function carregarUsuarios() {
    await carregarLista(
        APP_CONFIG.ENDPOINTS.usuarios,
        "users-table",
        [
            "id_usuario",
            "nome",
            "cpf",
            "email",
            "perfil"
        ]
    );
}

// LOGOUT

function fazerLogout() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);

    window.location.href = "/frontend/index.html";
}

// INICIALIZAÇÃO

document.addEventListener("DOMContentLoaded", () => {

    const formulario = document.getElementById("login-form");

    if (formulario) {
        formulario.addEventListener("submit", fazerLogin);
    }

    const botaoSair = document.getElementById("logout-button");

    if (botaoSair) {
        botaoSair.addEventListener("click", fazerLogout);
    }

    if (!obterToken()) {
        mostrarLogin();
        return;
    }

    if (document.getElementById("total-equipamentos")) {
        carregarDashboard();
    }

    if (document.getElementById("equipment-table")) {
        carregarEquipamentos();

        document.getElementById("equipment-reload")
            ?.addEventListener("click", carregarEquipamentos);
    }

    if (document.getElementById("stock-table")) {
        carregarEstoque();

        document.getElementById("stock-reload")
            ?.addEventListener("click", carregarEstoque);

        const secaoAdmin = document.getElementById(
            "admin-equipment-section"
        );

        if (secaoAdmin && usuarioEhAdmin()) {
            secaoAdmin.style.display = "block";
        }
    }

    if (document.getElementById("loans-table")) {
        carregarEmprestimos();

        document.getElementById("loans-reload")
            ?.addEventListener("click", carregarEmprestimos);
    }

    if (document.getElementById("users-table")) {
        carregarUsuarios();

        document.getElementById("users-reload")
            ?.addEventListener("click", carregarUsuarios);
    }
});
