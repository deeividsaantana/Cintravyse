# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Gestores e equipes de obra civil (engenheiros, encarregados, almoxarifado, administrativo). Muitos usam o sistema no canteiro, em celular, com pouca familiaridade com aplicativos. A pergunta obrigatória do projeto: uma pessoa cansada, sem facilidade com aplicativos, consegue usar sem travar?

## Product Purpose
ERP de obras civis em formato SaaS, para controlar a operação do dia: equipamentos e apontamento diário, equipes e presença, frentes de obra e cronograma, combustível e solicitações de compra. Sucesso: quem chega à tela entende em segundos o que está acontecendo na obra e o que precisa ser feito.

## Positioning
Gestão de obra no formato de ERP de gestão (padrão TOTVS): menu em árvore, abas de programas, grades de dados e filtros, sem perder a leitura rápida no celular.

## Operating Context
Uso diário no canteiro e no escritório. Lançamentos em celular, consulta e aprovação no computador. Dados de frentes por trecho (estaca/km) e de equipamentos por horímetro.

## Capabilities and Constraints
- Back-end: Supabase deste projeto (decidido pelo usuário em 01/12/2026). Não trocar.
- Front-end: React 19, TypeScript, Tailwind CSS 4, shadcn/Radix, lucide, GSAP (stack do repositório).
- Dados de exemplo no protótipo; nenhum dado real é mostrado fora da conta do usuário.
- Termos da obra: frente de obra, trecho, estaca, equipamento, horímetro, apontamento, equipe.
- Undecided: quais módulos entram na primeira fatia (proposta: Painel, Equipamentos, Cronograma).

## Brand Commitments
- Nome: Cintravyse (marca própria; RENEA é só cliente e aparece apenas em PDFs e login).
- Direção visual escolhida pelo usuário em 01/12/2026: "A: claro e arejado" (fundo claro, ação em azul).

## Evidence on Hand
- Protótipo anterior em `preview/prototipoErp.tsx` e prints em `/mnt/project-files/frontend-erp/recriar-front-1-12/prototipo/prints/`.
- Nenhuma métrica, depoimento ou cliente real foi confirmado para uso em tela pública.

## Product Principles
- Ler em segundos: o número mais importante aparece primeiro.
- Filtros e ações no mesmo lugar, sempre.
- Celular é tela de lançamento, não versão reduzida.
- Nada de dado inventado: ausência aparece como "Sem registro", nunca como zero.

## Accessibility & Inclusion
Alvos de toque de pelo menos 44 px no celular, contraste AA, navegação por teclado, respeito a prefers-reduced-motion, texto em português simples.
