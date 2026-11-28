// achievements.js — sincroniza usuário e envia pontuação.
// O jogador é sempre o usuário da sessão (cookie); o servidor ignora qualquer nome enviado.
// Não lança erro se a API não estiver disponível (funciona offline), mas informa ao jogo
// se a pontuação foi de fato registrada: a tela só deve somar pontos confirmados pelo servidor.
window.Achievements = (function(){
    /** Resolve sempre para { ok, status, data }; status 0 = sem conexão. */
    async function post(url, data){
        try{
            const r = await fetch(url, {
                method: 'POST',
                credentials: 'same-origin',
                headers: {'Content-Type':'application/json'},
                body: JSON.stringify(data || {})
            });
            const body = await r.json().catch(()=> null);
            if(!r.ok) console.debug('[Achievements] HTTP', r.status);
            return { ok: r.ok, status: r.status, data: body };
        }catch(e){
            console.debug('[Achievements] offline/fallback:', e.message);
            return { ok: false, status: 0, data: null };
        }
    }

    // O parâmetro é mantido por compatibilidade com os jogos, mas não é usado.
    async function syncUser(_nome){
        return (await post('/api/usuarios/sync', {})).data || {};
    }

    /**
     * Resolve para { ok, status, pontos, moedas }, onde pontos/moedas são os valores
     * efetivamente concedidos pelo servidor (podem ser menores que o pedido por causa do teto).
     */
    async function award({ addPoints=0, addCoins=0, game } = {}){
        const r = await post('/api/gamification/award', {
            addPontos: addPoints,
            addMoedas: addCoins,
            // rótulo do extrato de pontos do perfil; sem ele, deduz pela pasta do jogo (/games/<nome>/)
            jogo: game || ((typeof location !== 'undefined' && location.pathname || '').split('/').filter(Boolean)[1] || '')
        });
        const d = r.ok && r.data ? r.data : {};
        return {
            ok: r.ok,
            status: r.status,
            pontos: r.ok ? (d.pontosConcedidos || 0) : 0,
            moedas: r.ok ? (d.moedasConcedidas || 0) : 0
        };
    }

    /** Texto para o jogador quando o servidor não registrou a pontuação. */
    function rejectionMessage(result){
        switch(result && result.status){
            case 0: return 'Sem conexão com o servidor: pontos não registrados.';
            case 401: return 'Entre na sua conta para salvar seus pontos.';
            case 403: return 'Você não tem permissão para registrar estes pontos.';
            case 429: return 'Aguarde alguns segundos para ganhar pontos de novo.';
            case 400: return 'Pontuação inválida: pontos não registrados.';
            default: return 'Não foi possível registrar os pontos agora.';
        }
    }

    function toast(text){
        const t=document.createElement('div');
        t.textContent=text;
        t.style.cssText='position:fixed;bottom:18px;left:50%;transform:translateX(-50%);background:#0b1220;color:#e6eef8;padding:10px 14px;border-radius:12px;border:1px solid rgba(255,255,255,.12);box-shadow:0 10px 24px rgba(0,0,0,.35);z-index:9999';
        document.body.appendChild(t);
        setTimeout(()=>t.remove(), 2200);
    }

    /**
     * Missão da trilha da home aberta com ?missao=N na URL (null se o jogo foi aberto avulso).
     * progresso(pct) atualiza a barra do card; concluir() registra a conclusão e devolve
     * { ok, pontos } com os pontos creditados (0 ao refazer).
     */
    function mission(){
        const n = parseInt(new URLSearchParams(location.search).get('missao'), 10);
        if(!n) return null;
        return {
            numero: n,
            progresso: (pct) => post(`/api/missoes/${n}/progresso`, { percentual: Math.round(pct) }),
            concluir: async () => {
                const r = await post(`/api/missoes/${n}/concluir`, {});
                return { ok: r.ok, status: r.status, pontos: r.ok && r.data ? (r.data.pontosConcedidos || 0) : 0 };
            }
        };
    }

    /** Prêmio + aviso: mostra só os pontos que o servidor confirmou (vão para o perfil). */
    async function reward(points, coins, label){
        const r = await award({ addPoints: points, addCoins: coins });
        toast(r.ok ? `${label} +${r.pontos} pts` : rejectionMessage(r));
        return r;
    }

    return { syncUser, award, reward, rejectionMessage, toast, mission };
})();
