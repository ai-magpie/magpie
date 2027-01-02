<!-- 本文件由 scripts/build.ts 从 data/ 自动生成，请勿直接编辑；修改 data/ 后运行 `npm run build`。 -->

# Magpie

> 一份人工精选的 AI 工具清单。

**[在线浏览](https://ai-magpie.github.io/magpie/)**

大模型、Agent、视频、图像、语音、Agent Skills、MCP、RAG……按场景整理；每个工具一句话说清用途；官方链接定期检查，失效会替换或移除。

收录 259 个工具 · 数据更新 2026-11-29

**这是可复用的模板**：点「Use this template」创建仓库后，按 [TEMPLATE.md](TEMPLATE.md) 初始化站点。

## 目录

- [大模型](#大模型)
- [视频生成模型](#视频生成模型)
- [图像生成模型](#图像生成模型)
- [语音与音乐](#语音与音乐)
- [3D 与数字人](#3d-与数字人)
- [模型平台](#模型平台)
- [本地模型与推理](#本地模型与推理)
- [编程 Agent](#编程-agent)
- [AI 编辑器](#ai-编辑器)
- [Agent 开发框架](#agent-开发框架)
- [Agent Skills](#agent-skills)
- [MCP 生态](#mcp-生态)
- [AI 搜索与爬虫](#ai-搜索与爬虫)
- [知识库与 RAG](#知识库与-rag)
- [办公与通用 Agent](#办公与通用-agent)
- [学习资源](#学习资源)
- [模型目录与榜单](#模型目录与榜单)
- [工具导航](#工具导航)

## 大模型

语言与多模态基座模型家族，按厂商收录官方入口，不追具体版本号。

- [OpenAI GPT](https://openai.com/) — 覆盖通用对话、推理与多模态的模型家族，API 与 ChatGPT 同源。
- [Anthropic Claude](https://www.anthropic.com/claude) — 长上下文与工具调用见长，在编程和长程 Agent 任务中使用广泛。
- [Google Gemini](https://deepmind.google/models/gemini/) — 原生多模态模型家族，支持超长上下文与图像、音频、视频输入。
- [Meta Muse](https://ai.meta.com/muse/) — Meta 超级智能实验室的新一代模型家族，覆盖多模态与长上下文，兼有开放权重版本。
- [xAI Grok](https://x.ai/) — 强调实时信息与推理的模型家族，提供 API 与消费级产品。
- [DeepSeek](https://www.deepseek.com/) — 开源权重模型，分 Pro 与 Flash 两档，长上下文与代码能力突出。
- [阿里 Qwen](https://qwen.ai/) — 多尺寸开源权重家族，兼有闭源旗舰，中英文与代码场景覆盖广。
- [千问](https://www.qianwen.com/) — 阿里 Qwen 的国内网页版入口，对话、文档与联网搜索一体。
- [Mistral](https://mistral.ai/) — 欧洲厂商，提供开源权重与商用模型，覆盖文本、代码与多模态。
- [ByteDance Seed](https://seed.bytedance.com/) — 字节跳动的模型品牌，豆包系列覆盖文本、图像与视频生成。
- [豆包](https://www.doubao.com/) — 字节的 AI 助手网页版，豆包大模型的 C 端入口，覆盖对话与创作。
- [腾讯 Hunyuan](https://hunyuan.tencent.com/) — 腾讯自研模型家族，覆盖文本、多模态与 3D 生成，同时支撑元宝等自有产品。
- [腾讯元宝](https://yuanbao.tencent.com/) — 腾讯的 AI 助手网页版，覆盖对话、搜索与文档处理。
- [Z.ai GLM](https://z.ai/) — 智谱的 GLM 家族，以开源权重和 Agent 场景为主，提供 API 服务。
- [智谱 BigModel](https://www.bigmodel.cn/) — 智谱的开放平台，提供 GLM 系列 API、在线体验与开发工具。
- [百度 ERNIE](https://ernie.baidu.com/) — 百度自研模型家族，中文理解与搜索增强见长，芯片到应用全栈自研。
- [文心助手](https://yiyan.baidu.com/) — 百度的网页版 AI 助手，文心大模型的 C 端入口，偏办公与学习场景。
- [Moonshot Kimi](https://www.kimi.com/) — 长上下文与 Agent 能力见长，旗舰开源权重，提供 API 与办公产品。
- [MiniMax](https://www.minimaxi.com/) — 文本、语音与视频多模态模型，提供面向开发者的 API。
- [阶跃星辰 Step](https://www.stepfun.com/) — 阶跃星辰的模型家族，语言、视觉与语音多模态并重，端侧与 Agent 场景见长。
- [小米 MiMo](https://mimo.xiaomi.com/) — 小米的开源全模态模型家族，Pro 与 Flash 两档，推理能力突出。
- [华为 Pangu](https://www.huaweicloud.com/product/pangu.html) — 华为的盘古家族，openPangu 2.0 开源并深度适配昇腾，主打行业落地。
- [Amazon Nova](https://aws.amazon.com/ai/generative-ai/nova/) — AWS 自研的模型家族，覆盖文本、图像与视频，分档提供从轻量到前沿的能力。
- [Microsoft Phi](https://azure.microsoft.com/en-us/products/phi) — 微软的小参数模型家族，主打推理能力与端侧、边缘部署，多数开源权重。
- [NVIDIA Nemotron](https://developer.nvidia.com/nemotron) — 英伟达的开放模型家族，围绕推理与合成数据训练，可在 NIM 上直接部署。
- [Cohere Command](https://cohere.com/) — 面向企业的模型家族，主打私有化部署、检索增强与多语言，兼顾嵌入与重排。
- [Aleph Alpha](https://aleph-alpha.com/) — 德国主权 AI 厂商，强调可审计的本地化部署，2026 年与 Cohere 合并。
- [商汤 SenseNova](https://www.sensetime.com/cn) — 商汤的日日新家族，原生多模态，面向政企与行业场景，强调长程任务交付。
- [讯飞星火 Spark](https://xinghuo.xfyun.cn/) — 科大讯飞的自研模型家族，语音与中文理解见长，端云一体、国产算力训练。
- [百川 Baichuan](https://www.baichuan-ai.com/) — 专注医疗的大模型公司，Baichuan-M 系列主打低幻觉与循证问答。
- [美团 LongCat](https://longcat.chat/) — 美团的开放权重模型家族，以 MoE 架构主打推理效率，面向 Agent 场景。
- [面壁 MiniCPM](https://www.modelbest.cn/) — 面壁智能的端侧小模型家族，主打低算力设备上的多模态能力。
- [蚂蚁百灵 Ling](https://developer.ant-ling.com/) — 蚂蚁集团的开源模型家族，Ling 与 Ring 双线，MoE 架构主打推理效率。
- [零一万物 Yi](https://www.lingyiwanwu.com/) — 以大模型起家，转向企业 AI 落地与行业模型交付，提供配套平台。
- [上海 AI Lab InternLM](https://internlm.intern-ai.org.cn/) — 上海人工智能实验室的开源家族，书生系列覆盖语言与多模态，学术生态活跃。
- [Ai2 OLMo](https://allenai.org/olmo) — 完全开放的模型家族，权重、训练数据与代码一并公开，面向可复现的研究。
- [Thinking Machines Inkling](https://thinkingmachines.ai/) — 新晋前沿实验室，Inkling 系列面向通用推理与 Agent 任务，强调可定制。
- [Liquid AI](https://www.liquid.ai/) — 端侧优先的模型家族，LFM 系列面向设备本地推理与低功耗部署。
- [Reka](https://www.reka.ai/) — 多模态模型家族，覆盖文本、视觉与边缘部署，主打小体积高效率。
- [IBM Granite](https://www.ibm.com/granite) — IBM 的企业级开放模型家族，覆盖语言、代码与时间序列，强调合规。
- [Writer Palmyra](https://writer.com/) — Writer 的企业模型家族，Palmyra 系列面向内容生成与企业工作流。
- [AI21 Jamba](https://www.ai21.com/) — 混合 SSM-Transformer 架构，Jamba 系列主打长上下文与推理效率。
- [TII Falcon](https://falconllm.tii.ae/) — 阿联酋 TII 的开放权重家族，覆盖语言与多模态，是中东地区的代表模型。
- [Naver HyperCLOVA X](https://clova.ai/hyperclova) — 韩国 Naver 的模型家族，韩语与本地文化理解见长，提供企业级 API。
- [LG EXAONE](https://www.lgresearch.ai/) — LG AI 研究院的模型家族，韩英双语并重，开源权重与 API 平台并行。
- [Upstage Solar](https://www.upstage.ai/) — 韩国 Upstage 的模型家族，Solar 系列面向企业文档与韩语场景。
- [NTT tsuzumi](https://www.rd.ntt/e/research/LLM_tsuzumi.html) — 日本 NTT 的轻量模型家族，主打日语能力与低算力、本地化部署。
- [Sakana AI](https://sakana.ai/) — 日本 Sakana AI 的模型家族，Fugu 系列主打多模型编排与推理。
- [Sarvam](https://www.sarvam.ai/) — 印度全栈 AI 平台，覆盖印度多语言语音与文本模型，主打本地化。

## 视频生成模型

文生视频与图生视频模型，兼顾闭源产品与可自部署的开源权重。

- [OpenAI Sora](https://openai.com/sora) — 面向镜头叙事与物理一致性的视频生成产品，支持原生音频与故事板。
- [Google Veo](https://deepmind.google/models/veo/) — 原生音视频生成，强调镜头控制与画面一致性。
- [快手 Kling](https://kling.ai/) — 支持较长时长、多模态参考与镜头控制，面向创作者，中文站为 klingai.com。
- [ByteDance Seedance](https://seed.bytedance.com/en/seedance) — 支持文、图、音、视频混合参考，强调运动与主体一致性。
- [阿里 Wan](https://wan.video/) — 开源权重与托管服务并行，覆盖文生视频与图生视频。
- [MiniMax Hailuo](https://hailuoai.video/) — 人物表演与镜头运动见长，提供网页端与 API。
- [Runway](https://runwayml.com/) — 面向影视与广告的创作套件，含生成、编辑与后期工具。
- [Luma Dream Machine](https://lumalabs.ai/dream-machine) — 快速迭代的视频生成产品，强调自然运镜与一致角色。
- [Pika](https://pika.art/) — 轻量特效与短视频生成，适合社交媒体内容。
- [即梦 AI](https://jimeng.jianying.com/) — 字节跳动的 AIGC 创作平台，文生视频居国内第一梯队。
- [PixVerse](https://pixverse.ai/) — 自研视频生成模型，提供网页端与 API，为国际市场常用选择。
- [SpokesX](https://www.spokesx.com/) — 面向品牌与小团队的 AI 口播及短视频制作工作台，支持可复用虚拟演员、生成前积分报价与人工审阅，附免登录视频规划工具集。
- [Magic Hour](https://magichour.ai/) — 浏览器端 AI 视频、图像与音频创作及编辑平台，支持图生视频、对口型与换脸，并提供 API 与 SDK。
- [PalaPili](https://palapili.com/) — 浏览器内的多模型视觉 AI 工作台：文生图、图生视频与精修工具共用一张无限画布，画面可无限延展、分支并排比较。
- [Shuffle](https://www.textshuffle.com/) — 用产品或项目照片制作短视频并自动生成配文，用户确认后，Shuffle 可立即或定时将内容发布到 Instagram、TikTok 和 YouTube。
- [魔偶 AI](https://www.moouai.com/) — 面向短剧和商品视频制作的浏览器工作台，把剧本拆分、角色参考、分镜与生成镜头组织在一张可视化画布上。
- [LobbyClip](https://www.lobbyclip.com/) — 将两张朋友、情侣或宠物照片制作成短篇双人视频，先预览照片布局，再选择视频生成。
- [Lightricks LTX](https://huggingface.co/Lightricks/LTX-Video) — 开源权重视频模型，产品站为 ltx.studio，支持较快生成与本地部署。
- [腾讯 HunyuanVideo](https://github.com/Tencent-Hunyuan/HunyuanVideo) — 开源权重视频生成模型，支持本地推理与二次开发。

## 图像生成模型

文生图与图像编辑模型，覆盖闭源产品与开源权重的代表家族。

- [Midjourney](https://www.midjourney.com/) — 以审美风格著称的文生图产品，支持参考图与风格控制。
- [ChatGPT Images](https://platform.openai.com/docs/guides/image-generation) — OpenAI 的图像生成产品，API 侧以 GPT Image 提供，擅长文字渲染与指令遵循。
- [Gemini Image](https://deepmind.google/models/gemini-image/) — Google 的 Gemini 图像模型，Nano Banana 系列以多轮编辑与角色一致性见长。
- [ByteDance Seedream](https://seed.bytedance.com/en/seedream) — 字节跳动的图像生成模型，支持文字渲染、多图参考与批量生成。
- [Recraft](https://www.recraft.ai/) — 面向品牌与矢量图形的生成工具，擅长图标、插画与一致风格。
- [Ideogram](https://ideogram.ai/) — 以文字排版和海报生成为特色的图像模型。
- [Adobe Firefly](https://www.adobe.com/products/firefly.html) — 集成在 Adobe 创意工具中的生成模型，强调商用授权与素材工作流。
- [Krea](https://www.krea.ai/) — 面向创作者的实时生成与放大工具，支持风格参考与局部编辑。
- [Leonardo](https://leonardo.ai/) — 主流 AI 图像平台之一，已被 Canva 收购，擅长资产与工作流。
- [Beautyface](https://beautyface.app/) — 浏览器端的 AI 写真与人像编辑工具：上传自拍生成影棚布光的职业头像，可换背景、换装、修饰肤质与重新打光。
- [OVOV AI](https://ovov.ai/) — 用文字或参考图生成和编辑图片，还可将单张图的主体与补绘的背景拆开，导出分层 PSD 或独立 PNG。
- [FLUX](https://bfl.ai/) — Black Forest Labs 的图像模型家族，开源权重与托管 API 并行。
- [Stable Diffusion](https://stability.ai/) — Stability AI 的开源权重图像模型，社区微调与工具链成熟。
- [Qwen-Image](https://github.com/QwenLM/Qwen-Image) — 阿里通义的开源图像模型，中文文字渲染与图像编辑见长。
- [腾讯 HunyuanImage](https://github.com/Tencent-Hunyuan/HunyuanImage-3.0) — 腾讯的开源图像生成模型，支持中英文提示词与高质量出图。

## 语音与音乐

语音合成、语音识别与音乐生成模型，兼顾实时 API 与可自部署方案。

- [ElevenLabs](https://elevenlabs.io/) — 语音合成与克隆平台，支持多语言、情感控制与实时流式输出。
- [Cartesia](https://cartesia.ai/) — 低延迟语音合成模型，面向实时对话与语音 Agent。
- [Deepgram](https://deepgram.com/) — 语音识别与合成 API，主打低延迟与电话场景。
- [Inworld TTS](https://inworld.ai/tts) — 面向游戏与角色对话的语音合成，强调情感与表演控制。
- [MiniMax Audio](https://www.minimax.io/audio) — 语音合成与克隆服务，支持多语言与长文本。
- [Fish Audio](https://fish.audio/) — 语音合成托管平台，底层开源权重为 fish-speech，支持声音克隆。
- [OpenAI Audio](https://platform.openai.com/docs/guides/audio) — OpenAI 的音频接口总览，覆盖语音合成、转写与实时对话。
- [Whisper](https://github.com/openai/whisper) — OpenAI 开源的语音识别模型，可本地部署与微调。
- [Suno](https://suno.com/) — 文生音乐平台，可生成含人声与编曲的完整歌曲。
- [Udio](https://www.udio.com/) — 文生音乐平台，已与环球、华纳达成授权和解，将转型为授权曲库新平台。
- [Riffusion](https://riffusion.com/) — 文生音乐平台，自研 FUZZ 模型为 Suno 之外的热门选择。
- [Stable Audio](https://stableaudio.com/) — Stability AI 的音频生成模型，支持音效与音乐片段。
- [Lyria](https://deepmind.google/models/lyria/) — Google 的音乐生成模型家族，面向配乐与音效生成。

## 3D 与数字人

从文本或图片生成 3D 资产，以及数字人视频两类工具；3D 侧含开源权重方案。

- [Tripo AI](https://www.tripo3d.ai/) — 文本/图片/草图转 3D 的在线生成器，同类产品中流量领先，面向游戏与电商。
- [Meshy](https://www.meshy.ai/) — 文本/图片生成 3D 资产的老牌平台，覆盖游戏资产与 3D 打印，工作流完整（建模、纹理、绑骨）。
- [Hyper3D Rodin](https://hyper3d.ai/) — 以几何细节见长的 3D 生成服务，支持文本与多图输入，提供精细网格与材质控制。
- [腾讯 Hunyuan3D](https://github.com/Tencent-Hunyuan/Hunyuan3D-2.1) — 腾讯的开源 3D 生成模型（几何+纹理），可本地部署，另有在线产品版。
- [TRELLIS 2](https://github.com/microsoft/TRELLIS.2) — 微软研究院的开源图生 3D 模型（4B 参数），输出 PBR 贴图资产，可生成 1536³ 高分辨率。
- [Stable Fast 3D](https://github.com/Stability-AI/stable-fast-3d) — Stability AI 的开源图生 3D 模型，强调生成速度（已被更强的 SPAR3D 接棒）。
- [HeyGen](https://www.heygen.com/) — 数字人视频平台，形象克隆、口型同步与多语言配音见长，可端到端自动成片。
- [Synthesia](https://www.synthesia.io/) — 企业级数字人视频平台，主打培训与营销场景，企业合规体系完善。
- [Sparc3D](https://github.com/lizhihao6/Sparc3D) — 高分辨率 3D 形状建模框架，用稀疏表示与稀疏 VAE 重建细节丰富的网格，Hi3D v1.0 在其基础上构建。
- [CSM](https://csm.ai/) — Common Sense Machines 的 3D 生成平台，文本/图片转 3D，横评常客。
- [D-ID](https://www.d-id.com/) — 数字人视频平台，照片开口说话的早期代表，主打营销与客服场景。

## 模型平台

托管 API、推理服务与云平台，按接入方式收录；此处只收平台与网关，模型本身见大模型分类。

- [OpenRouter](https://openrouter.ai/) — 统一路由多家模型，按量计费，适合快速比较多模型效果。
- [Together AI](https://www.together.ai/) — 托管开源模型与微调服务，提供兼容 OpenAI 的接口。
- [Fireworks AI](https://fireworks.ai/) — 面向生产环境的推理服务，强调低延迟与模型微调。
- [Groq](https://groq.com/) — 自研 LPU 推理硬件，主打低延迟的文本与语音模型服务。
- [Cerebras](https://www.cerebras.ai/) — 晶圆级芯片推理，适合超高速生成场景。
- [Baseten](https://www.baseten.co/) — 模型部署与推理平台，支持自定义模型与自动扩缩容。
- [Modal](https://modal.com/) — Serverless GPU 平台，适合推理与训练的无服务器部署。
- [SambaNova](https://sambanova.ai/) — 自研 RDU 芯片的低延迟推理服务商。
- [NVIDIA NIM](https://www.nvidia.com/en-us/ai/) — NVIDIA 的推理微服务与 GPU 云，依托 CUDA 生态自托管模型。
- [Replicate](https://replicate.com/) — 以社区模型为特色的托管推理，覆盖图像、视频与音频。
- [fal.ai](https://fal.ai/) — 面向生成式媒体的推理平台，图像与视频模型接入快。
- [DeepInfra](https://deepinfra.com/) — 按 token 计费的开源模型推理服务，价格透明。
- [硅基流动 SiliconFlow](https://siliconflow.cn/) — 国内模型 API 平台，聚合开源与国产模型。
- [Amazon Bedrock](https://aws.amazon.com/bedrock/) — AWS 的托管模型服务，统一接入多家厂商模型。
- [Google Vertex AI](https://cloud.google.com/vertex-ai) — Google Cloud 的模型与 Agent 平台，托管 Gemini 等模型。
- [Azure AI Foundry](https://azure.microsoft.com/en-us/products/ai-foundry) — 微软的模型与 Agent 平台，托管 OpenAI 及第三方模型。
- [Vercel AI Gateway](https://vercel.com/ai-gateway) — 统一网关，按请求路由多家模型并集中计费。
- [Cloudflare Workers AI](https://developers.cloudflare.com/workers-ai/) — 边缘运行时上的模型推理，适合轻量、低延迟场景。
- [火山方舟](https://www.volcengine.com/product/ark) — 字节跳动的模型服务平台，托管豆包与 Seed 系列。
- [阿里百炼](https://www.aliyun.com/product/bailian) — 阿里云的模型与应用平台，托管通义与第三方模型。
- [ModelScope 魔搭](https://modelscope.cn/) — 国内模型社区与托管平台，按在线推理平台属性归入此处；模型仓库浏览见模型目录分类。
- [Ace Data Cloud](https://platform.acedata.cloud/) — 托管模型平台，对话提供 OpenAI 兼容接口，图像与视频生成按实际用量消耗积分。
- [SuperToken](https://supertoken.id/) — 预付费的多模型 AI API 网关，兼容 OpenAI 与 Anthropic 接口，用一个 API key 调用多家模型。

## 本地模型与推理

在自己的机器或集群上运行开源模型，兼顾隐私、成本与可控性。

- [Ollama](https://ollama.com) — 一条命令在本地运行开源模型，并提供常用 REST 接口。
- [llama.cpp](https://github.com/ggml-org/llama.cpp) — C/C++ 推理引擎，支持 GGUF 量化与多平台部署。
- [vLLM](https://github.com/vllm-project/vllm) — 高吞吐推理与服务引擎，核心是 PagedAttention。
- [SGLang](https://github.com/sgl-project/sglang) — 面向高并发服务的推理框架，提供 RadixAttention 等优化。
- [LM Studio](https://lmstudio.ai) — 桌面端本地模型运行器，带图形界面与本地 API。
- [llamafile](https://github.com/mozilla-ai/llamafile) — 把模型与运行时打包成单个可执行文件，双击即可本地运行。
- [Open WebUI](https://openwebui.com/) — 开源的本地模型 Web 界面，常与 Ollama 搭配使用。
- [Jan](https://jan.ai/) — 开源的桌面端本地 AI 客户端，兼容 OpenAI 接口并支持离线运行。
- [KoboldCpp](https://github.com/LostRuins/koboldcpp) — 基于 llama.cpp 的单文件推理前端，面向写作与互动场景。
- [ExLlamaV3](https://github.com/turboderp-org/exllamav3) — 面向消费级 GPU 的快速推理引擎，配套服务端为 TabbyAPI。
- [Unsloth](https://github.com/unslothai/unsloth) — 单卡 LoRA/QLoRA 微调库，速度快、显存占用低。
- [MLX](https://github.com/ml-explore/mlx) — Apple 为自家芯片设计的数组框架，支持本地训练与推理。

## 编程 Agent

终端与编辑器里的自主编程代理；IDE 插件按 Agent 能力归入，完整编辑器见 AI 编辑器分类。

- [Claude Code](https://claude.com/product/claude-code) — Anthropic 的终端编程代理，可读取仓库、执行命令并修改代码。
- [OpenAI Codex CLI](https://github.com/openai/codex) — OpenAI 的开源终端编码代理，支持沙箱执行与审批。
- [DeepSeek Harness (DSH)](https://github.com/deepseek-ai/deepseek-harness) — DeepSeek 的 Agent harness，支持 Skills、MCP、子 Agent 与插件。
- [Aider](https://aider.chat) — 在终端里与 LLM 结对编程，自动生成并提交 Git 变更。
- [OpenHands](https://github.com/OpenHands/OpenHands) — 开源自主编程 Agent，可在沙箱中执行多步开发任务。
- [Devin](https://devin.ai/) — Cognition 的云端自主软件工程师 Agent，多 Agent 产品线代表。
- [Goose](https://github.com/aaif-goose/goose) — 开源本地 Agent，现由 AAIF（Linux 基金会）托管，支持扩展与多模型。
- [opencode](https://github.com/sst/opencode) — 开源的终端编程 Agent，提供 TUI 与多模型切换。
- [Gemini CLI](https://github.com/google-gemini/gemini-cli) — Google 的终端 Agent，可调用 Gemini 并执行本地操作。
- [Qwen Code](https://github.com/QwenLM/qwen-code) — 阿里开源的终端编程 Agent，适配 Qwen 系列模型。
- [Cline](https://cline.bot) — VS Code 内的自主编程 Agent，可规划并执行多步任务。
- [Amp](https://ampcode.com/) — 独立公司 Amp 的编程 Agent（源自 Sourcegraph），强调代码库级理解。
- [Crush](https://github.com/charmbracelet/crush) — Charm 的终端编程 Agent，界面与交互体验见长。

## AI 编辑器

把 AI 内置到编辑器与 IDE 的产品，强调补全、对话与跨文件编辑。

- [Cursor](https://cursor.com) — AI 优先的代码编辑器，支持跨文件编辑与 Agent 模式。
- [GitHub Copilot](https://github.com/features/copilot) — GitHub 的 AI 编程助手，覆盖补全、对话与代码审查。
- [Devin Desktop](https://devin.ai/desktop) — Cognition 的 Agent 优先 IDE，前身为 Windsurf，以多 Agent 管理为核心。
- [Google Antigravity](https://antigravity.google/) — Google 的 Agent 优先 IDE，基于 Gemini，内置浏览器控制与多 Agent 管理。
- [Continue](https://continue.dev) — 开源 IDE 编程助手，可接入自有模型或本地模型。
- [Zed](https://zed.dev/) — 高性能协作编辑器，内置 AI 补全与 Agent 面板。
- [Trae](https://www.trae.ai/) — 字节跳动的 AI IDE，提供中文场景与 Agent 模式。
- [Kiro](https://kiro.dev/) — AWS 的 AI IDE，以规格驱动开发与任务拆解为特色。
- [JetBrains AI](https://www.jetbrains.com/ai/) — JetBrains 系 IDE 内置的 AI 能力总览，含 AI Assistant 与 Junie 编程 Agent。

## Agent 开发框架

构建、编排与部署 Agent 的库与运行时；检索/提示优化类边界工具的收录口径见各自描述。

- [LangGraph](https://github.com/langchain-ai/langgraph) — 以图结构编排有状态 Agent，支持持久化与人工介入。
- [CrewAI](https://github.com/crewAIInc/crewAI) — 面向多 Agent 协作的框架，用角色与任务描述工作流。
- [AutoGen](https://github.com/microsoft/autogen) — 微软的多 Agent 对话框架，仓库已归档，官方继任为 Microsoft Agent Framework。
- [AG2](https://github.com/ag2ai/ag2) — AutoGen 原作者团队主导的社区延续版，持续活跃迭代。
- [Microsoft Agent Framework](https://learn.microsoft.com/en-us/agent-framework/) — 微软的 Agent 开发框架，覆盖 .NET 与 Python，支持多 Agent 工作流。
- [OpenAI Agents SDK](https://github.com/openai/openai-agents-python) — 轻量多 Agent 框架，提供任务交接、护栏与追踪。
- [Google ADK](https://github.com/google/adk-python) — Google 的 Agent 开发套件，支持工具、多 Agent 与部署。
- [AWS Strands](https://github.com/strands-agents/sdk-python) — AWS 的模型驱动 Agent SDK，强调工具调用与多 Agent。
- [PydanticAI](https://ai.pydantic.dev) — Pydantic 团队的类型安全 Agent 框架，强调结构化输出。
- [smolagents](https://github.com/huggingface/smolagents) — Hugging Face 的轻量框架，以代码执行作为 Agent 动作。
- [LlamaIndex](https://github.com/run-llama/llama_index) — 面向私有数据的 LLM 应用框架，按 Agent 能力（工具调用、记忆）收录；检索内核详见知识库分类。
- [Mastra](https://mastra.ai/) — TypeScript 优先的 Agent 框架，内置工作流、记忆与评测。
- [Vercel AI SDK](https://ai-sdk.dev/) — TypeScript 生态的 AI 应用 SDK，统一多模型、工具与结构化输出。
- [DSPy](https://dspy.ai/) — 用声明式程序优化提示与流程，按「可评测 Agent 管线」口径收录；提示词优化本身属学习方法。

## Agent Skills

把可复用能力封装成 SKILL.md 的规范、注册表与合集；代表性技能可收，不逐个收录技能包。

- [Agent Skills 规范](https://agentskills.io/specification) — SKILL.md 的字段、目录结构与加载规则，跨工具通用的能力封装格式。
- [anthropics/skills](https://github.com/anthropics/skills) — Anthropic 官方技能示例与 skill-creator，可作为编写模板。
- [Claude Code Skills 文档](https://code.claude.com/docs/en/skills) — Claude Code 中技能的位置、发现机制与调用方式。
- [skills.sh](https://skills.sh/) — Vercel 维护的技能注册表与安装 CLI，可浏览和分发技能。
- [awesome-claude-skills](https://github.com/Chat2AnyLLM/awesome-claude-skills) — 社区维护的技能索引，按来源仓库汇总可发现的 SKILL.md。
- [obra/superpowers](https://github.com/obra/superpowers) — 面向工程流程的技能合集，覆盖规划、调试与协作。
- [Akii Schema Markup](https://github.com/akii-technologies-ltd/akii-seo-ai-search-optimizer/tree/main/skills/schema-markup) — 用 Claude Code 检查单个网页已有的结构化数据，并生成或审核符合页面内容的 JSON-LD 建议。
- [DSH Skills](https://github.com/deepseek-ai/deepseek-harness/blob/HEAD/docs/subsystems/skills.zh.md) — DSH 的技能子系统文档，说明技能发现、加载与调用方式。

## MCP 生态

Model Context Protocol 的规范、注册表、目录与开发工具；不逐个收录 Server。

- [MCP 官方文档](https://modelcontextprotocol.io/) — 协议规范、SDK 与接入指南的入口。
- [MCP Registry](https://registry.modelcontextprotocol.io/) — 官方 Server 注册表，可按命名空间检索与发布。
- [Smithery](https://www.smithery.ai/) — MCP Server 目录，现由 Arcade.dev 运营，托管接入服务已关停。
- [PulseMCP](https://www.pulsemcp.com/) — 万级规模的 MCP Server 目录，官方 Registry 共建方之一。
- [mcp.so](https://mcp.so/) — 社区维护的 MCP Server 索引，按场景与客户端筛选。
- [Glama MCP](https://glama.ai/mcp/servers) — 可检索并对比 MCP Server 的目录，提供接入信息。
- [awesome-mcp-servers](https://github.com/punkpeye/awesome-mcp-servers) — 社区精选 Server 列表，按语言与用途分类。
- [FastMCP](https://github.com/PrefectHQ/fastmcp) — 用 Python 快速编写 MCP Server 的框架，现由 Prefect 维护。
- [MCP Inspector](https://github.com/modelcontextprotocol/inspector) — 调试 MCP Server 的官方工具，可查看工具与消息。
- [MCP TypeScript SDK](https://github.com/modelcontextprotocol/typescript-sdk) — 官方 TypeScript SDK，用于实现 Server 与 Client。
- [MCP Python SDK](https://github.com/modelcontextprotocol/python-sdk) — 官方 Python SDK，内置 fastmcp 包；社区独立版 FastMCP 现由 Prefect 维护。

## AI 搜索与爬虫

带引用的 AI 搜索引擎，与网页搜索、抓取、转换及 AI 可见度检查的工具与 API；模型自带联网见大模型分类。

- [Perplexity](https://www.perplexity.ai/) — 带引用的 AI 搜索引擎，自建索引，消费级产品之外提供面向开发者的 Agent API。
- [Google AI Mode](https://www.google.com/) — Google 搜索内置的对话式 AI 模式，直接生成带引用的答案，可生成图表等交互界面。
- [秘塔 AI 搜索](https://metaso.cn/) — 自研 MetaLLM 的国产 AI 搜索，无广告，学术与文库检索见长，结果可转为大纲与脑图。
- [天工超级智能体](https://www.tiangong.cn/) — 昆仑万维的 AI 办公智能体（前身为天工 AI 搜索），国内版 tiangong.cn、海外版 skywork.ai，交付文档、PPT、表格等成品。
- [Kagi](https://kagi.com/) — 订阅制无广告无跟踪的搜索引擎，结果可深度个性化定制（屏蔽/加权站点），提供 API。
- [Exa](https://exa.ai/) — 为 AI 而建的语义搜索 API，按含义而非关键词检索，单次调用返回正文与关键片段。
- [Tavily](https://tavily.com/) — 为 Agent 设计的搜索 API，返回整合好的带引用结果，LangChain 生态最常用，附 CLI 与 MCP。
- [Brave](https://brave.com/) — 独立索引（不依赖 Google/Bing）的搜索 API，企业可选零数据保留，隐私合规见长。
- [SerpAPI](https://serpapi.com/) — 实时抓取 Google/Bing 等搜索结果页并转为结构化 JSON 的 API，覆盖 SERP 各类模块。
- [Jina AI](https://jina.ai/) — 一个密钥打通网页读取（URL 转 Markdown）、搜索、向量与重排的 API，RAG 数据准备常用。
- [Firecrawl](https://www.firecrawl.dev/) — 网页抓取与转换 API，真实浏览器渲染，JS 重、登录墙页面也能输出干净 Markdown 或结构化数据。
- [Context7](https://context7.com/) — Upstash 开源的编程文档检索服务，按库与版本返回最新文档和代码示例，MCP/CLI 可接入。
- [Crawl4AI](https://crawl4ai.com/) — 开源的 LLM 友好爬虫，为 AI 管道输出干净 Markdown 与结构化数据，免费自托管。
- [ScrapeGraphAI](https://scrapegraphai.com/) — 开源的 LLM 驱动抓取框架，用自然语言描述即可输出结构化数据。
- [Browser Use](https://browser-use.com/) — 开源的 LLM 浏览器操作库，让 Agent 像人一样浏览、点击、填表完成抓取任务。
- [CrestGeo](https://crestgeo.com) — 输入品牌名或网址，查看品牌在豆包等 AI 里的可见度，并检查网站的 robots.txt、JSON-LD、llms.txt 等技术信号。

## 知识库与 RAG

搭建知识库与 RAG 的工具链，从文档解析到检索与编排。

- [Dify](https://dify.ai/) — 开源的低代码 Agent 与 RAG 平台，支持可视化工作流。
- [RAGFlow](https://ragflow.io/) — 开源的 RAG 引擎，擅长复杂文档解析与检索。
- [FastGPT](https://fastgpt.in/) — 轻量的知识库与 Agent 平台，部署简单、接口兼容 OpenAI。
- [LangChain](https://www.langchain.com/) — 最广泛使用的 LLM 应用编排框架，RAG 链路生态成熟。
- [LlamaIndex](https://www.llamaindex.ai/) — 面向私有数据的检索框架，内置大量数据连接器。
- [Haystack](https://haystack.deepset.ai/) — deepset 的 RAG 编排框架，支持检索、生成与评测。
- [GraphRAG](https://github.com/microsoft/graphrag) — 微软的图谱增强检索方案，适合全局性问题的知识组织。
- [R2R](https://github.com/SciPhi-AI/R2R) — 开源的 RAG 引擎与 API，支持多模态文档与 Agent 检索。
- [Qdrant](https://github.com/qdrant/qdrant) — 开源向量数据库，支持过滤、混合检索与分布式部署。
- [Milvus](https://github.com/milvus-io/milvus) — 云原生分布式向量数据库，适合十亿级向量检索。
- [pgvector](https://github.com/pgvector/pgvector) — Postgres 的向量检索扩展，复用现有数据库栈即可上手。
- [Chroma](https://github.com/chroma-core/chroma) — 轻量开源嵌入数据库，适合原型与本地检索。
- [Unstructured](https://unstructured.io/) — 文档解析与切分工具，把 PDF、HTML 等转成结构化数据。

## 办公与通用 Agent

日常工作 AI 产品与通用 Agent；设计工具仅在 AI 深度集成时收录，生成模型见图像生成分类。

- [NotebookLM](https://notebooklm.google.com/) — 基于资料的 AI 笔记与研究助手，可生成摘要、问答与音频概览。
- [Notion AI](https://www.notion.com/product/ai) — Notion 内置的 AI 写作、检索与数据库助手。
- [Gamma](https://gamma.app/) — 用提示词生成演示文稿、文档与网页，支持模板与品牌样式。
- [Canva](https://www.canva.com/) — 在线设计平台，内置文生图、抠图与版式生成等 AI 能力。
- [Manus](https://manus.im/) — 通用 Agent 产品，可分解任务并调用工具完成多步工作。
- [Orkas](https://orkas.ai/?lang=zh) — 开源、本地优先的桌面 AI 工作台，可协调多个智能体，把项目资料整理成调研简报、文档等交付物。
- [Genspark](https://www.genspark.ai/) — 通用 Agent 与搜索产品，可生成报告、幻灯片与网页。
- [Perplexity](https://perplexity.ai/) — AI 搜索与调研助手，Deep Research 覆盖办公调研场景。
- [Granola](https://www.granola.ai/) — 面向会议的 AI 笔记工具，结合本地音频与手写笔记生成纪要。
- [Otter](https://otter.ai/) — 会议转写与纪要工具，支持实时字幕与行动项提取。
- [Fathom](https://fathom.video/) — AI 会议记录工具，免费档慷慨，纪要与行动项提取见长。
- [Microsoft 365 Copilot](https://www.microsoft.com/en-us/microsoft-365/copilot) — Office 应用与 Teams 中的 AI 助手，覆盖文档、邮件与会议。
- [Google Workspace Gemini](https://workspace.google.com/solutions/ai/) — Gmail、Docs、Meet 等 Workspace 应用中的 Gemini 助手。

## 学习资源

系统学习大模型与 Agent 的课程、论文、博客与通讯，偏长期价值而非工具。

- [DeepLearning.AI](https://www.deeplearning.ai/) — 吴恩达团队的 AI 课程平台，覆盖 LLM、Agent 与工程实践。
- [Hugging Face Learn](https://huggingface.co/learn) — Hugging Face 的免费课程与教程，覆盖 NLP、Agent 与模型部署。
- [fast.ai](https://www.fast.ai/) — 面向实践者的免费深度学习课程，强调自顶向下学习。
- [Karpathy Zero to Hero](https://karpathy.ai/zero-to-hero.html) — 从零实现语言模型的系列课程，适合理解 LLM 原理。
- [3Blue1Brown 神经网络](https://www.3blue1brown.com/topics/neural-networks) — 神经网络与 Transformer 的可视化视频，理解原理的最佳入门。
- [arXiv cs.CL](https://arxiv.org/list/cs.CL/recent) — 计算语言学子分类的预印本列表，是追踪模型与 Agent 进展的最快来源。
- [simonwillison.net](https://simonwillison.net/) — Simon Willison 的博客，LLM 应用与工具链的一手实践笔记，信噪比极高。
- [Ahead of AI](https://magazine.sebastianraschka.com/) — Sebastian Raschka 的通讯，LLM 研究与实践结合，含从零构建课程。
- [Interconnects](https://www.interconnects.ai/) — Nathan Lambert 的通讯，RLHF 与后训练方向最具影响力的研究解读。
- [Latent Space](https://www.latent.space/) — 面向 AI 工程师的播客与通讯，关注工程实践与产品落地。

## 模型目录与榜单

查询模型能力、价格与排名的评测基准与上游数据源，用来校准清单而非替代清单。

- [LMArena](https://lmarena.ai/) — 基于人类对战投票的模型排名，偏主观体验。
- [Artificial Analysis](https://artificialanalysis.ai/) — 对比模型质量、速度与价格，适合选型。
- [LiveBench](https://livebench.ai/) — 持续更新题目的抗污染榜单，被广泛用于选型参考。
- [models.dev](https://models.dev/) — 开源的模型与提供商元数据库，含上下文、价格与能力标记。
- [Hugging Face Models](https://huggingface.co/models) — 开源模型仓库，可查权重、许可与下载量。
- [Ollama Library](https://ollama.com/library) — 可直接 ollama run 的模型清单，适合本地试跑。
- [OpenCompass](https://github.com/open-compass/OpenCompass) — 上海 AI Lab 的开源评测体系，覆盖语言与多模态基准。
- [HELM](https://crfm.stanford.edu/helm/) — 斯坦福 CRFM 的全景式模型评测，强调透明与可复现，现处维护模式。
- [SWE-bench](https://www.swebench.com/) — 真实仓库 Issue 的编程评测，衡量 Agent 修 bug 能力。

## 工具导航

AI 工具导航、目录与选型站，按场景、可用性与对比信息帮助发现工具。

- [58q8 山羊胡导航](https://www.58q8.com/) — 按场景包整理 AI 工具的导航站，并单列国内可用已核验工具，支持多个工具字段并排对比。

## 贡献

发现遗漏或失效的工具，欢迎提交 PR。请按分类收录，每个工具附一句话说明它解决什么问题。提交前运行 `npm run format` 统一格式。

编辑 `data/sections/` 下的 JSON 文件后运行 `npm run build` 重新生成 README，不要直接修改本文件。

提交前可运行 `npm run check:links` 抽查外链，失效链接请替换或移除。

## 许可

[MIT](LICENSE) © ai-magpie
