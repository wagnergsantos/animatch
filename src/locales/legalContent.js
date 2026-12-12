export const legalContent = {
  'pt-BR': {
    about: {
      title: 'Sobre o AniMatch',
      sections: [
        {
          title: '1. O que é o AniMatch',
          paragraphs: [
            'O AniMatch é uma ferramenta independente, gratuita e sem fins comerciais, desenvolvida para analisar preferências pessoais e oferecer recomendações personalizadas de animes.',
            'A ferramenta consulta listas públicas disponibilizadas pelos próprios usuários em plataformas compatíveis, como AniList, Kitsu e MyAnimeList.',
            'A partir dessas informações, o AniMatch analisa os animes concluídos ou em andamento, as avaliações pessoais atribuídas pelo usuário e as avaliações da comunidade. Com esses dados, calcula indicadores de afinidade por gêneros e outras características, como formato e país de origem.',
            'Esses indicadores são utilizados para organizar e ordenar a lista de animes que o usuário deseja assistir (Plan to Watch), sugerindo títulos que apresentam maior compatibilidade com suas preferências.',
            'O AniMatch não é uma plataforma de streaming, não hospeda episódios, não administra as listas originais dos usuários e não altera os dados nas plataformas de origem.',
          ],
        },
        {
          title: '2. Fontes de dados e propriedade intelectual',
          paragraphs: [
            'As informações sobre animes são obtidas por meio de APIs e serviços disponibilizados por plataformas de terceiros, incluindo AniList, Kitsu e MyAnimeList.',
            'Essas informações podem incluir identificadores, títulos, gêneros, formatos, quantidade de episódios, avaliações da comunidade e referências a imagens e serviços de streaming.',
            'O AniMatch não reivindica propriedade sobre os títulos, personagens, marcas, imagens, obras ou demais conteúdos pertencentes a terceiros. Os direitos autorais e demais direitos de propriedade intelectual permanecem com seus respectivos titulares.',
            'O AniMatch não armazena arquivos de imagens de capas nem textos de sinopses em seu banco de dados. Referências e metadados necessários ao funcionamento da ferramenta podem ser armazenados temporariamente no navegador ou sincronizados em nuvem, conforme as opções escolhidas pelo usuário.',
            'O uso das informações fornecidas pelas plataformas externas está sujeito às condições e aos termos aplicáveis de cada fornecedor.',
          ],
        },
        {
          title: '3. Independência',
          paragraphs: [
            'O AniMatch é um projeto independente e não possui vínculo, parceria, patrocínio ou endosso oficial do AniList, Kitsu ou MyAnimeList. Os nomes e as marcas dessas plataformas são mencionados exclusivamente para identificar os serviços com os quais o AniMatch pode interagir.',
          ],
        },
      ],
    },
    privacy: {
      title: 'Política de Privacidade',
      lastUpdated: 'Última atualização: 12 de dezembro de 2026',
      intro: 'Esta Política de Privacidade explica como o AniMatch coleta, consulta, utiliza, armazena e protege informações durante a utilização do serviço. O AniMatch busca limitar o tratamento de informações ao necessário para oferecer suas funcionalidades de análise de preferências e recomendação personalizada.',
      sections: [
        {
          title: '1. Responsável pelo tratamento',
          paragraphs: [
            'O responsável pelo AniMatch e pelo tratamento de dados no âmbito do serviço é: Controlador: Wagner Santos. Canal para solicitações de privacidade e proteção de dados: animatch@duck.com ou github.com/wagnergsantos/animatch/issues.',
            'Para solicitações que envolvam dados pessoais, recomenda-se utilizar o e-mail indicado acima para evitar a exposição de informações em espaços públicos.',
          ],
        },
        {
          title: '2. Informações consultadas nas plataformas externas',
          paragraphs: [
            'Para realizar as análises e recomendações, o AniMatch consulta listas públicas de animes disponibilizadas pelo próprio usuário nas plataformas compatíveis (identificadores, títulos, notas, gêneros, status de visualização).',
            'A consulta depende da disponibilidade pública das listas e do funcionamento das APIs de terceiros. Listas públicas de outros usuários pesquisadas não são enviadas à nuvem sem o vínculo explícito da conta pelo titular.',
            'Durante o uso, o seu navegador se conecta diretamente às APIs do AniList e do Kitsu e carrega as imagens de capa a partir dos servidores do AniList, do Kitsu e do MyAnimeList. Como em qualquer acesso à internet, esses serviços recebem o seu endereço IP e dados técnicos do navegador, e os tratam conforme as próprias políticas de privacidade.',
            'No caso do MyAnimeList, devido a restrições técnicas do provedor (CORS), as requisições passam por um servidor intermediário (proxy). O endereço IP do requisitante é processado exclusivamente em memória de forma volátil durante até 60 segundos para prevenção de abusos e controle de taxa de requisições (rate limiting). O código do AniMatch não grava o seu endereço IP nem as suas listas em disco ou banco de dados. O proxy e a tradução rodam na infraestrutura da Cloudflare. Esses provedores podem registrar metadados técnicos das requisições, como endereço IP, data e hora, em registros operacionais e de segurança, conforme as próprias políticas e prazos de retenção.',
            'Tradução sob demanda de sinopses: ao solicitar tradução, apenas o título e o texto da sinopse em inglês são transmitidos ao serviço Cloudflare Workers AI. Não enviamos seus dados de conta, listas ou perfil.',
          ],
        },
        {
          title: '3. Armazenamento local no navegador',
          paragraphs: [
            'As informações consultadas são normalizadas e armazenadas localmente no navegador do usuário utilizando IndexedDB (listas de animes e metadados) e localStorage (configurações, preferências de tema/idioma, últimos usuários pesquisados e histórico de buscas recentes).',
            'O cache das listas possui prazo de validade de até seis horas, podendo ser atualizado por nova sincronização ou removido pelos controles de limpeza do aplicativo.',
          ],
        },
        {
          title: '4. Sincronização em nuvem e contas vinculadas',
          paragraphs: [
            'Criar uma conta é opcional. Ao criar a conta, o AniMatch passa a guardar no Supabase os seus dados de autenticação e as suas preferências. As listas de animes só são enviadas à nuvem depois que você confirma que a conta do provedor é sua, pelo botão "Vincular e salvar na minha nuvem".',
            'Visitantes ou usuários sem conta vinculada mantêm seus dados de listas estritamente locais no navegador (IndexedDB).',
          ],
        },
        {
          title: '5. Informações armazenadas na nuvem',
          paragraphs: [
            'Ao criar uma conta, são armazenados no Supabase os dados de autenticação e as preferências do usuário (tema, idioma, serviços de streaming, modo de exibição). Quando você vincula explicitamente uma conta de provedor externo, também são armazenados os usernames vinculados e snapshots das listas de animes (títulos, notas e status).',
            'A autenticação é gerenciada pelo Supabase Auth: armazenamos o e-mail do usuário e senhas protegidas com hash criptográfico seguro (sem armazenamento em texto simples) ou tokens de autenticação social.',
            'Login com Google: se você escolher entrar com o Google, o Google confirma a sua identidade e envia ao AniMatch, por meio do Supabase Auth, o seu e-mail, nome e foto de perfil. O e-mail identifica a sua conta. O nome e a foto ficam nos dados da conta no Supabase e não são exibidos no app. Você pode revogar o acesso em myaccount.google.com/permissions.',
          ],
        },
        {
          title: '6. Processamento das recomendações',
          paragraphs: [
            'O perfil de gosto do usuário e os cálculos de afinidade (Match) são executados 100% no navegador durante a execução em memória RAM local e não saem do dispositivo. As preferências só são sincronizadas se você criar uma conta, e o histórico de notas e listas só é enviado à nuvem caso vincule a conta do provedor.',
          ],
        },
        {
          title: '7. Finalidades do tratamento',
          paragraphs: [
            'As informações são utilizadas estritamente para gerar recomendações personalizadas, permitir persistência multi-dispositivo e proteger o acesso às funcionalidades. O AniMatch não comercializa listas pessoais nem perfis de gosto.',
          ],
        },
        {
          title: '8. Cookies e Armazenamento Local',
          paragraphs: [
            'O AniMatch utiliza unicamente armazenamento local estritamente necessário ao funcionamento (localStorage e IndexedDB para cache de listas, preferências e histórico recente).',
            'Para medir visitas agregadas e métricas técnicas de desempenho (Core Web Vitals), o site utiliza o Cloudflare Web Analytics, que opera sem cookies e sem rastreamento individual entre sites.',
            'O aplicativo não utiliza cookies de rastreamento de terceiros nem redes de publicidade direcionada.',
          ],
        },
        {
          title: '9. Direitos dos titulares (LGPD)',
          paragraphs: [
            'Nos termos da LGPD (Art. 18), você pode solicitar confirmação de tratamento, acesso, correção, eliminação de dados e revogação de consentimento pelo canal oficial de privacidade.',
          ],
        },
        {
          title: '10. Exclusão de dados',
          paragraphs: [
            'Você pode limpar dados locais a qualquer momento pelo botão "Limpar dados locais". Contas na nuvem podem ser permanentemente excluídas na tela de Configurações ("Excluir minha conta e dados da nuvem").',
          ],
        },
        {
          title: '11. Transferência internacional de dados',
          paragraphs: [
            'Para operar a hospedagem, o proxy do MyAnimeList, a tradução sob demanda (Cloudflare Workers AI), as métricas cookieless (Cloudflare Web Analytics) e a sincronização em nuvem opcional (Supabase), dados técnicos de requisição e informações de contas autenticadas podem ser processados em servidores localizados fora do Brasil, sob as garantias contratuais e medidas de proteção adotadas pelos respectivos provedores.',
          ],
        },
      ],
    },
    terms: {
      title: 'Termos de Uso',
      lastUpdated: 'Última atualização: 24 de novembro de 2026',
      intro: 'Ao utilizar o AniMatch, o usuário declara que leu e compreendeu estes Termos de Uso.',
      sections: [
        {
          title: '1. Sobre o serviço',
          paragraphs: [
            'O AniMatch é uma ferramenta independente de análise de preferências e recomendação personalizada de animes. O serviço não hospeda, transmite ou disponibiliza episódios de animes e não substitui as plataformas de origem das listas.',
          ],
        },
        {
          title: '2. Condições de utilização',
          paragraphs: [
            'Para utilizar as consultas, o usuário deve disponibilizar uma lista pública nas plataformas compatíveis. O usuário é responsável pelas informações fornecidas e não deve vincular contas de terceiros como se fossem suas.',
          ],
        },
        {
          title: '3. Vínculo de contas e sincronização',
          paragraphs: [
            'A sincronização em nuvem é opcional e exige confirmação explícita de titularidade. Listas públicas consultadas sem vínculo permanecem armazenadas apenas localmente no navegador.',
          ],
        },
        {
          title: '4. Idade mínima',
          paragraphs: [
            'O AniMatch estabelece, como política própria de utilização de contas em nuvem, a idade mínima de 16 anos. O tratamento de dados pessoais de crianças e adolescentes observa as exigências legais aplicáveis, especialmente o princípio do melhor interesse.',
          ],
        },
        {
          title: '5. Uso das plataformas externas',
          paragraphs: [
            'O AniMatch depende das APIs públicas de AniList, Kitsu e MyAnimeList, sem controle sobre a disponibilidade ininterrupta dos serviços externos.',
          ],
        },
        {
          title: '6. Recomendações e resultados',
          paragraphs: [
            'As recomendações são produzidas por cálculos estatísticos e constituem estimativas de compatibilidade, não garantias de qualidade ou previsões absolutas.',
          ],
        },
        {
          title: '7. Propriedade intelectual',
          paragraphs: [
            'A identidade visual, código e elementos originais do AniMatch pertencem ao desenvolvedor. Títulos, marcas e artes pertencem aos seus respectivos titulares.',
          ],
        },
        {
          title: '8. Disponibilidade e limitações',
          paragraphs: [
            'O serviço é disponibilizado gratuitamente "no estado em que se encontra" (as is), sem garantias de funcionamento ininterrupto.',
          ],
        },
        {
          title: '9. Encerramento da conta',
          paragraphs: [
            'O usuário pode encerrar o uso ou solicitar a exclusão de sua conta e dados na nuvem a qualquer momento nas Configurações.',
          ],
        },
      ],
    },
  },
  en: {
    about: {
      title: 'About AniMatch',
      sections: [
        {
          title: '1. What is AniMatch',
          paragraphs: [
            'AniMatch is an independent, free, and non-commercial tool designed to analyze personal preferences and provide personalized anime recommendations.',
            'The tool queries public lists shared by users on compatible platforms, including AniList, Kitsu, and MyAnimeList.',
            'Based on this data, AniMatch analyzes completed or watching titles, personal scores, and community averages. It calculates genre affinity indicators and other media traits like format and release year.',
            'These insights are used to rank and organize your "Plan to Watch" list, prioritizing titles with the highest genuine compatibility with your taste.',
            'AniMatch is not a streaming platform, does not host video files, does not manage user accounts on external platforms, and never modifies your original lists.',
          ],
        },
        {
          title: '2. Data sources & intellectual property',
          paragraphs: [
            'Anime information is retrieved via official public APIs provided by AniList, Kitsu, and MyAnimeList.',
            'This data includes identifiers, titles, genres, formats, episode counts, community scores, cover images, and streaming references.',
            'AniMatch claims no ownership over third-party titles, characters, trademarks, or visual artwork. All copyrights and intellectual property remain with their respective owners.',
            'AniMatch does not store image files or synopsis texts in its database. References and metadata are cached temporarily in your browser or synced to the cloud according to your preferences.',
          ],
        },
        {
          title: '3. Independence',
          paragraphs: [
            'AniMatch is an independent project with no official affiliation, sponsorship, or endorsement from AniList, Kitsu, or MyAnimeList. Third-party brand names are used strictly for service identification.',
          ],
        },
      ],
    },
    privacy: {
      title: 'Privacy Policy',
      lastUpdated: 'Last updated: December 12, 2026',
      intro: 'This Privacy Policy explains how AniMatch collects, accesses, uses, stores, and protects information. AniMatch minimizes data collection strictly to what is required for personalized recommendation features.',
      sections: [
        {
          title: '1. Data Controller',
          paragraphs: [
            'The controller responsible for personal data processing within AniMatch is Wagner Santos. Privacy contact: animatch@duck.com or github.com/wagnergsantos/animatch/issues.',
            'For requests involving personal data, please contact us via email to avoid posting sensitive details in public repositories.',
          ],
        },
        {
          title: '2. External Platform Information',
          paragraphs: [
            'To generate recommendations, AniMatch queries public anime lists provided by the user on compatible platforms (titles, genres, ratings, watch status).',
            'Queries depend on public list availability and external API health. Searching other public usernames never saves their data to the cloud unless explicitly linked by the owner.',
            'During use, your browser connects directly to the AniList and Kitsu APIs and loads cover images from AniList, Kitsu, and MyAnimeList servers. As with any internet request, these services receive your IP address and browser technical data, handling them according to their own privacy policies.',
            'For MyAnimeList, due to technical provider restrictions (CORS), queries are routed through an intermediate proxy server. The requester’s IP address is processed strictly in volatile memory for up to 60 seconds solely for abuse prevention and rate limiting. AniMatch code does not write your IP address or your lists to disk or a database. AniMatch is hosted on Cloudflare, and the proxy and translation features run on Cloudflare infrastructure. Those providers may log technical request metadata, such as IP address, date, and time, in operational and security logs under their own policies and retention periods.',
            'On-demand synopsis translation: when requested, only the English title and synopsis text are sent to Cloudflare Workers AI. We do not transmit your account, list, or profile data.',
          ],
        },
        {
          title: '3. Local Browser Storage',
          paragraphs: [
            'Retrieved data is normalized and stored locally in your browser using IndexedDB (anime list cache) and localStorage (user preferences, theme, language, recent searches).',
            'List caches expire within six hours and can be refreshed or cleared at any time via in-app controls.',
          ],
        },
        {
          title: '4. Cloud Synchronization & Linked Accounts',
          paragraphs: [
            'Creating an account is optional. Once you create an account, AniMatch stores your authentication data and preferences in Supabase. Your anime lists are only uploaded to the cloud after you confirm ownership of the external provider account via the "Link and save to my cloud" button.',
            'Guest users and unlinked accounts keep their anime list data strictly local to the browser (IndexedDB).',
          ],
        },
        {
          title: '5. Cloud-Stored Data',
          paragraphs: [
            'When you create an account, Supabase stores your authentication data and user preferences (theme, language, streaming subscriptions, display settings). When you explicitly link an external provider account, linked usernames and snapshots of your anime lists (titles, status, ratings) are also stored.',
            'Authentication is handled securely via Supabase Auth: we store your user email and cryptographically hashed passwords (no plain-text passwords) or social login tokens.',
            'Google Sign-In: if you choose to sign in with Google, Google verifies your identity and sends your email, name, and profile picture to AniMatch via Supabase Auth. Your email identifies your account. Your name and profile picture remain in your Supabase account metadata and are not displayed in the app. You can revoke access anytime at myaccount.google.com/permissions.',
          ],
        },
        {
          title: '6. Recommendation Processing',
          paragraphs: [
            'Taste profiles and Bayesian affinity calculations (Match) are computed 100% inside client-side RAM and never leave your device. Preferences are only synchronized if you create an account, and ratings and lists are only uploaded to the cloud if you link your provider account.',
          ],
        },
        {
          title: '7. Processing Purposes',
          paragraphs: [
            'Data is processed solely to provide recommendations, enable cross-device synchronization, and secure features. AniMatch never sells user lists or personal taste profiles.',
          ],
        },
        {
          title: '8. Cookies & Local Storage',
          paragraphs: [
            'AniMatch uses browser storage (localStorage and IndexedDB) strictly required for application functionality (list caching, preferences, recent history).',
            'To measure aggregated visits and technical performance metrics (Core Web Vitals), the site uses Cloudflare Web Analytics, which operates without cookies and without cross-site individual tracking.',
            'The application does not use third-party tracking cookies or targeted advertising networks.',
          ],
        },
        {
          title: '9. User Rights (GDPR / LGPD)',
          paragraphs: [
            'Under data protection laws, you have the right to access, rectify, export, or erase your data, or revoke consent at any time through our official privacy contact.',
          ],
        },
        {
          title: '10. Data Deletion',
          paragraphs: [
            'You can clear local data via the "Clear local data" button. Cloud accounts can be permanently deleted anytime in Settings ("Delete my account and cloud data").',
          ],
        },
        {
          title: '11. International Data Transfers',
          paragraphs: [
            'To operate hosting, the MyAnimeList proxy, on-demand translation (Cloudflare Workers AI), cookieless analytics (Cloudflare Web Analytics), and optional cloud synchronization (Supabase), technical request data and authenticated account data may be processed on servers outside Brazil, subject to the contractual safeguards and data protection standards of those providers.',
          ],
        },
      ],
    },
    terms: {
      title: 'Terms of Use',
      lastUpdated: 'Last updated: November 24, 2026',
      intro: 'By accessing or using AniMatch, you agree to be bound by these Terms of Use.',
      sections: [
        {
          title: '1. About the Service',
          paragraphs: [
            'AniMatch is an independent anime recommendation and preference analysis tool. The service does not stream, host, or distribute video content and does not replace original cataloging platforms.',
          ],
        },
        {
          title: '2. Conditions of Use',
          paragraphs: [
            'You must maintain a public anime list on supported platforms to use recommendation features. You must not link third-party accounts without authorization.',
          ],
        },
        {
          title: '3. Account Linking & Sync',
          paragraphs: [
            'Cloud sync is optional and requires explicit confirmation of account ownership. Unlinked public queries remain strictly stored in your local browser.',
          ],
        },
        {
          title: '4. Minimum Age',
          paragraphs: [
            'AniMatch policy requires users creating cloud accounts to be at least 16 years of age in compliance with applicable child and adolescent protection standards.',
          ],
        },
        {
          title: '5. External Services',
          paragraphs: [
            'AniMatch relies on public APIs from AniList, Kitsu, and MyAnimeList. We do not guarantee uninterrupted third-party integration availability.',
          ],
        },
        {
          title: '6. Recommendations Disclaimer',
          paragraphs: [
            'Recommendations are generated via statistical modeling and represent compatibility estimates, not absolute ratings or quality guarantees.',
          ],
        },
        {
          title: '7. Intellectual Property',
          paragraphs: [
            'Original UI code and design elements belong to AniMatch. Third-party titles, artwork, and trademarks belong to their respective copyright holders.',
          ],
        },
        {
          title: '8. Availability & Warranty',
          paragraphs: [
            'The service is provided free of charge on an "as is" and "as available" basis without express or implied warranties.',
          ],
        },
        {
          title: '9. Account Termination',
          paragraphs: [
            'You may stop using the service and delete your cloud account and stored preferences at any time in the Settings page.',
          ],
        },
      ],
    },
  },
  ja: {
    about: {
      title: 'AniMatchについて',
      sections: [
        {
          title: '1. AniMatchについて',
          paragraphs: [
            'AniMatchは、個人の好みを分析し、最適なアニメを提案する独立した無料の非商用ツールです。',
            'AniList、Kitsu、MyAnimeListなどの対応プラットフォーム上で公開されているユーザーのリストを参照して動作します。',
            '視聴済み作品のスコアやコミュニティ平均を分析し、ジャンルごとの親和性やフォーマットなどの特徴をベイズ推定により算出します。',
            'これらの指標を活用し、あなたの「Plan to Watch（見たいリスト）」を好みに合致する順にスマートに並び替えます。',
            'AniMatchは動画配信サービスではなく、動画ファイルのホスティングや外部プラットフォームのリスト改変は行いません。',
          ],
        },
        {
          title: '2. データソースと知的財産権',
          paragraphs: [
            'アニメ関連のメタデータはAniList、Kitsu、MyAnimeListの公式公開APIを通じて取得されています。',
            'タイトル、キャラクター、商標、画像などの知的財産権はすべて各権利者および配信事業者に帰属します。',
            'AniMatchのサーバーには画像ファイルやあらすじ本文は保存されず、ブラウザのキャッシュまたはクラウド同期設定としてのみ保持されます。',
          ],
        },
        {
          title: '3. 独立性',
          paragraphs: [
            'AniMatchは独立した個人プロジェクトであり、AniList、Kitsu、MyAnimeListとは公式な提携・推奨関係はありません。サービス名は互換性識別の目的でのみ使用しています。',
          ],
        },
      ],
    },
    privacy: {
      title: 'プライバシーポリシー',
      lastUpdated: '最終更新日：2026年12月12日',
      intro: '本プライバシーポリシーは、AniMatchにおける情報の収集、利用、保管、および保護方針を説明するものです。必要な最小限のデータのみを処理します。',
      sections: [
        {
          title: '1. データ管理者',
          paragraphs: [
            'AniMatchのデータ管理責任者：Wagner Santos。プライバシーに関するお問い合わせ窓口：animatch@duck.com または github.com/wagnergsantos/animatch/issues。',
            '個人情報を含むお問い合わせは、公開リポジトリでの情報露出を避けるため、上記メールアドレス宛にお願いいたします。',
          ],
        },
        {
          title: '2. 参照する外部情報',
          paragraphs: [
            'レコメンド生成のため、ユーザーが指定した公開アニメリスト（タイトル、ジャンル、評価スコア、視聴ステータス）を参照します。',
            'アカウント連携を行っていない他のユーザーの公開リストを検索した場合でも、本人の明示的な連携なしにクラウドへ保存されることはありません。',
            '利用中、お使いのブラウザはAniListおよびKitsuのAPIに直接接続し、AniList、Kitsu、MyAnimeListのサーバーからカバー画像を読み込みます。一般的なインターネット通信と同様に、これらのサービスはお客様のIPアドレスやブラウザの技術情報を受信し、各社のプライバシーポリシーに従って取り扱います。',
            'MyAnimeListの場合、プロバイダ側の技術的制限（CORS）により、通信は中間プロキシサーバーを経由します。不正利用防止およびレートリミット制御のため、接続元IPアドレスは揮発性メモリ上で最大60秒間のみ一時処理されます。AniMatchのコードがお客様のIPアドレスやリストをディスクやデータベースに記録することはありません。AniMatchはCloudflare上でホストされており、プロキシおよび翻訳機能はCloudflareのインフラストラクチャ上で動作します。これらのプロバイダは、それぞれのポリシーおよび保持期間に従い、運用・セキュリティログとしてIPアドレスや日時などの技術的メタデータを記録する場合があります。',
            'オンデマンドのあらすじ翻訳：翻訳要求時、英語タイトルとあらすじテキストのみがCloudflare Workers AIに送信されます。アカウント、リスト、プロフィールのデータが送信されることはありません。',
          ],
        },
        {
          title: '3. ブラウザへのローカル保存',
          paragraphs: [
            '取得したデータは、IndexedDB（アニメリストのキャッシュ）およびlocalStorage（設定、言語、テーマ、最近の検索履歴）にローカル保存されます。',
            'キャッシュは最大6時間で失効し、設定画面からいつでも手動で消去可能です。',
          ],
        },
        {
          title: '4. クラウド同期と連携アカウント',
          paragraphs: [
            'アカウント作成は任意です。アカウントを作成すると、AniMatchはSupabase上に認証情報と設定を保存します。アニメリストがクラウドに送信されるのは、「連携してクラウドに保存」ボタンで外部アカウントの所有権を確認した後に限られます。',
            'ゲストユーザーや未連携アカウントのリストデータは、ブラウザのローカル（IndexedDB）のみに保持されます。',
          ],
        },
        {
          title: '5. クラウドに保存される情報',
          paragraphs: [
            'アカウントを作成すると、Supabase上に認証データおよび設定情報（テーマ、言語、配信サブスクリプション、表示設定）が保存されます。外部プロバイダのアカウントを明示的に連携した場合、連携ユーザー名およびアニメリストのスナップショット（タイトル、評価、ステータス）も保存されます。',
            '認証はSupabase Authによって安全に管理されます。メールアドレスと暗号化ハッシュ化されたパスワード（平文保存なし）またはソーシャルログインのトークンのみを保存します。',
            'Googleログイン：Googleでのログインを選択した場合、Googleが本人確認を行い、Supabase Authを通じてメールアドレス、氏名、プロフィール画像がAniMatchに送信されます。メールアドレスはアカウントの識別に利用され、氏名と画像はSupabaseのアカウント情報内に保持されますが、アプリ画面には表示されません。アクセス許可は myaccount.google.com/permissions からいつでも取り消せます。',
          ],
        },
        {
          title: '6. レコメンド処理',
          paragraphs: [
            '好みのプロファイルおよび親和性計算（Match）は、ブラウザ実行時に端末のRAM内でのみ100%直接計算され、端末外に送信されることはありません。設定はアカウントを作成した場合にのみ同期され、評価履歴やリストは外部アカウントを連携した場合にのみクラウドに保存されます。',
          ],
        },
        {
          title: '7. 利用目的',
          paragraphs: [
            'データはアニメのレコメンド提供、端末間同期、アカウント保護の目的にのみ使用されます。個人リストや好みのデータを販売することは一切ありません。',
          ],
        },
        {
          title: '8. Cookieおよびローカルストレージ',
          paragraphs: [
            'AniMatchはサービスの基本機能（リストのキャッシュ、設定、最近の履歴）に必要なローカルストレージのみを使用します。',
            'アクセス数やパフォーマンス指標（Core Web Vitals）の集計には、Cookieを使用せず個人を追跡しないCloudflare Web Analyticsを利用しています。',
            'サードパーティによる追跡用Cookieやターゲティング広告ネットワークは使用していません。',
          ],
        },
        {
          title: '9. 利用者の権利 (GDPR / LGPD)',
          paragraphs: [
            '利用者は、自身のデータへのアクセス、訂正、削除、同意撤回を公式窓口を通じていつでも請求できます。',
          ],
        },
        {
          title: '10. データの削除',
          paragraphs: [
            'ブラウザのローカルデータは「ローカルデータを消去」から即時削除できます。クラウドアカウントは設定画面の「アカウントとクラウドデータを削除」から完全に消去可能です。',
          ],
        },
        {
          title: '11. データの国際移転',
          paragraphs: [
            'ホスティング、MyAnimeListプロキシ、オンデマンド翻訳（Cloudflare Workers AI）、Cookie不使用のアクセス解析（Cloudflare Web Analytics）、および任意のクラウド同期（Supabase）を提供するため、技術的リクエストデータや認証済みアカウント情報がブラジル国外のサーバーで処理される場合があります。これらの処理は各プロバイダの契約上の保護措置およびプライバシー保護基準に従って行われます。',
          ],
        },
      ],
    },
    terms: {
      title: '利用規約',
      lastUpdated: '最終更新日：2026年11月24日',
      intro: 'AniMatchをご利用いただくことで、本利用規約に同意したものとみなされます。',
      sections: [
        {
          title: '1. サービスについて',
          paragraphs: [
            'AniMatchは独立したアニメレコメンドおよび好み分析ツールです。動画配信やファイルの配布は行いません。',
          ],
        },
        {
          title: '2. 利用条件',
          paragraphs: [
            '機能を利用するには、対応サービス上で公開リストを保持している必要があります。第三者のアカウントを許可なく自己のものとして登録してはなりません。',
          ],
        },
        {
          title: '3. アカウント連携と同期',
          paragraphs: [
            'クラウド同期は任意です。未連携の公開リスト検索データはブラウザのローカルにのみ保存されます。',
          ],
        },
        {
          title: '4. 年齢制限',
          paragraphs: [
            'クラウドアカウントを作成して利用する場合、保護規定に準拠し16歳以上である必要があります。',
          ],
        },
        {
          title: '5. 外部サービスへの依存',
          paragraphs: [
            'AniList、Kitsu、MyAnimeListの公開APIに依存しており、外部サービスの継続的かつ永続的な提供を保証するものではありません。',
          ],
        },
        {
          title: '6. レコメンドの免責',
          paragraphs: [
            'レコメンド結果は統計的手法に基づく推定値であり、作品の品質や満足度を絶対的に保証するものではありません。',
          ],
        },
        {
          title: '7. 知的財産権',
          paragraphs: [
            'AniMatchの独自コードおよびデザインの権利は開発者に帰属します。作品名、商標、画像は各権利者に帰属します。',
          ],
        },
        {
          title: '8. サービスの現状有姿提供',
          paragraphs: [
            '本サービスは無料にて「現状有姿 (as is)」で提供され、中断のない動作を保証するものではありません。',
          ],
        },
        {
          title: '9. アカウントの終了',
          paragraphs: [
            '利用者はいつでも本サービスの利用を中止し、設定画面からアカウントとデータを完全に削除することができます。',
          ],
        },
      ],
    },
  },
}
