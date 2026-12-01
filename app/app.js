const API_URL ="http://127.0.0.1:8000/equipamentos"

    const tabelaBody = document.getElementById("lista-equipamentos")

    function formatarStatus(status) {
        const statusFormatado = {
            DISPONIVEL: "Disponivel",
            INDISPONIVEL: "Indisponivel",
            MANUTENCAO: "Manutenção"
        };
        return statusFormatado [status] || status;
    }

    async function carregarEquipamentos() {
        let equipamentos;
        try {
            const resposta = await fetch(API_URL, {
                headers: {
                    "Authorization": `Bearer ${localStorage.getItem("token")}`
                }
            });
            if (!resposta.ok) {
                throw new Error("Erro ao encontrar equipamentos")
            }

            equipamentos = await resposta.json();

            tabelaBody.innerHTML = "";

            equipamentos.forEach(eq => {

                tabelaBody.innerHTML += `
                <tr>
                    <td>${eq.numero_serie}</td>
                    <td>${eq.nome}</td>
                    <td>${eq.descricao || "-"}</td>
                    <td>${formatarStatus(eq.status_equipamento)}</td>
                </tr>
                `;
            });
            if (equipamentos.length ===0) {
                tabelaBody.innerHTML = `
                <tr><td colspan="4">Nenhum equipamento encontrado".</td></tr>
                `;
            }
        }catch (erro) {
            console.error(erro);
            tabelaBody.innerHTML = `
            <tr><td> colspan="4">Erro ao carregar equipamento.</td></tr>
            `;
        }

    const filtroStatus = document.getElementById("filtro-status");

    filtroStatus.addEventListener("change", function(evento) {
    const statusSelecionado = filtroStatus.value;

    const equipamentosFiltrados = equipamentos.filter(eq => {

        return statusSelecionado === "" ||
               eq.status_equipamento === statusSelecionado;

    });
console.log(equipamentosFiltrados)
    tabelaBody.innerHTML = "";

    equipamentosFiltrados.forEach(eq => {

        tabelaBody.innerHTML += `
            <tr>
                <td>${eq.numero_serie}</td>
                <td>${eq.nome}</td>
                <td>${eq.descricao || "-"}</td>
                <td>${formatarStatus(eq.status_equipamento)}</td>
            </tr>
        `;

    });

    if (equipamentosFiltrados.length === 0) {
        tabelaBody.innerHTML = `
            <tr>
                <td colspan="4">Nenhum equipamento encontrado.</td>
            </tr>
        `;
    }

});
    }

    
    carregarEquipamentos();