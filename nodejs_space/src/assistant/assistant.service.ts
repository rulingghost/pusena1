import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { foldTr } from '../common/text';
import { calculatePregnancyProgress, calculateCycleProgress } from '../common/dates';
import { ReportAssistantResponseDto } from './dto/assistant.dto';
import * as fs from 'fs';
import { join } from 'path';

export interface AssistantDialogueMessage {
  id: string;
  sender: 'assistant' | 'user';
  text: string;
  options?: string[];
  timestamp: string;
}

const VERCEL_AI_GATEWAY_URL = 'https://ai-gateway.vercel.sh/v1/chat/completions';
const GATEWAY_MODELS = ['google/gemini-2.5-flash-lite', 'alibaba/qwen3.5-flash'];
const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';
const DEFAULT_GROQ_MODEL = 'openai/gpt-oss-20b';
const POLLINATIONS_URL = 'https://text.pollinations.ai/openai';

function estimateConceptionPercent(cycleDay: number, cycleLength: number, periodLength: number): {
  percent: number;
  ovulationDay: number;
  fertileStart: number;
  fertileEnd: number;
  phase: string;
} {
  const safeLen = Math.max(21, Math.min(45, Math.round(cycleLength || 28)));
  const safePer = Math.max(2, Math.min(10, Math.round(periodLength || 5)));
  const safeDay = ((Math.max(1, Math.round(cycleDay || 1)) - 1) % safeLen) + 1;
  const ovulationDay = Math.max(safePer + 2, safeLen - 14);
  const fertileStart = Math.max(safePer + 1, ovulationDay - 5);
  const fertileEnd = Math.min(safeLen - 2, ovulationDay + 1);
  const offset = safeDay - ovulationDay;

  let percent = 1;
  let phase = 'Luteal evre (adet öncesi)';
  if (safeDay <= safePer) {
    phase = 'Menstrüel evre (regl dönemi)';
    percent = offset >= -5 ? 6 : 1;
  } else if (safeDay < fertileStart) {
    phase = 'Foliküler evre';
    percent = offset === -6 ? 4 : 2;
  } else if (safeDay <= fertileEnd) {
    phase = 'Yumurtlama (ovülasyon) penceresi';
    const map: Record<number, number> = {
      [-5]: 10,
      [-4]: 16,
      [-3]: 20,
      [-2]: 27,
      [-1]: 31,
      0: 33,
      1: 9,
    };
    percent = map[offset] ?? 10;
  } else {
    phase = 'Luteal evre (adet öncesi)';
    percent = offset === 2 ? 3 : 1;
  }
  return { percent, ovulationDay, fertileStart, fertileEnd, phase };
}

@Injectable()
export class AssistantService {
  private readonly logger = new Logger(AssistantService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  async getDailyInsight(userId: string) {
    const [settings, pregnancy] = await Promise.all([
      this.prisma.userSettings.findUnique({ where: { userId } }),
      this.prisma.pregnancy.findUnique({ where: { userId } }),
    ]);

    const isPregnancyActive = Boolean(
      settings?.activeModules?.includes('pregnancy') && pregnancy && pregnancy.isActive,
    );

    if (isPregnancyActive && pregnancy) {
      const prog = calculatePregnancyProgress(pregnancy.lastMenstrualPeriod, pregnancy.dueDate);
      const currentWeek = prog.week;
      const remainingDays = prog.daysRemaining;

      return {
        mode: 'pregnancy',
        title: 'Pusena Sağlık Asistanı',
        phaseName: `${currentWeek}. Gebelik Haftası`,
        headline: pregnancy.babyName
          ? `${pregnancy.babyName} bebeğin aramıza katılmasına ${remainingDays} gün kaldı!`
          : `Bebeğinizin aramıza katılmasına ${remainingDays} gün kaldı!`,
        cardPrompt: `Bebeğiniz şu an ${currentWeek}. haftada hızla büyüyor. Bugün bedeninizdeki değişimleri ve miniğinizin gelişimini keşfedelim.`,
        cycleDay: currentWeek,
        conversation: [
          {
            id: 'msg-1',
            sender: 'assistant',
            text: `Merhaba! Gebeliğinizin ${currentWeek}. haftasındasınız. Bu hafta bebeğinizin duyu organları ve sinir sistemi hızla gelişiyor. Dilediğiniz soruyu yazabilirsiniz.`,
            options: [],
            timestamp: 'Şimdi',
          },
        ],
      };
    }

    const latestCycle = await this.prisma.periodCycle.findFirst({
      where: { userId },
      orderBy: { startDate: 'desc' },
    });

    let cycleDay = 8;
    let cycleLength = 28;
    let periodLength = 5;
    if (latestCycle) {
      cycleLength = latestCycle.cycleLength;
      periodLength = latestCycle.periodLength;
      const cycleProg = calculateCycleProgress(latestCycle.startDate, latestCycle.cycleLength, latestCycle.periodLength);
      cycleDay = cycleProg.currentCycleDay;
    }

    const est = estimateConceptionPercent(cycleDay, cycleLength, periodLength);
    let phase = est.phase;
    let phaseDesc = 'Östrojen hormonu artıyor, enerjiniz ve odaklanma yeteneğiniz yükselişte.';
    let prompt = `Döngünüz ${cycleDay} gün önce başladı. Bugün vücudunuzda neler olduğunu birlikte keşfedelim.`;
    let fertileCountdown = Math.max(0, est.fertileStart - cycleDay);
    let ovulationCountdown = Math.max(0, est.ovulationDay - cycleDay);

    if (cycleDay <= periodLength) {
      phase = 'Menstrüasyon (Regl)';
      phaseDesc = 'Rahim içi tabaka yenileniyor. Bedeninize dinlenme ve şefkat alanı açın.';
      prompt = `Döngünüzün ${cycleDay}. günündesiniz. Dinlenmek ve enerjinizi toplamak için harika bir gün.`;
    } else if (cycleDay < est.fertileStart) {
      phase = 'Foliküler Evre';
      phaseDesc = 'Foliküller olgunlaşıyor, östrojen yükselişiyle zindelik ve yaratıcılık artıyor.';
      prompt = `Döngünüz ${cycleDay} gün önce başladı. Bugün vücudunuzda neler olabileceğini görelim.`;
    } else if (cycleDay <= est.fertileEnd) {
      phase = 'Ovülasyon (Yumurtlama)';
      phaseDesc = `En doğurgan günlerinizdesiniz! Bugün tahmini gebe kalma olasılığı ~%${est.percent}.`;
      prompt = `Yumurtlama döneminizdesiniz! Doğurganlığın en yüksek olduğu penceredesiniz.`;
      fertileCountdown = 0;
      ovulationCountdown = 0;
    } else {
      phase = 'Luteal Evre';
      phaseDesc = 'Progesteron hormonu baskın. Vücut sakinleşiyor ve kendini yeniliyor.';
      prompt = `Döngünüzün ${cycleDay}. günündesiniz. Kendinizi şımartmak ve dinlenmek için ideal zaman.`;
      fertileCountdown = Math.max(1, cycleLength - cycleDay + est.fertileStart);
      ovulationCountdown = Math.max(1, cycleLength - cycleDay + est.ovulationDay);
    }

    return {
      mode: 'cycle',
      title: 'Pusena Sağlık Asistanı',
      phaseName: phase,
      phaseDescription: phaseDesc,
      cycleDay,
      fertileCountdown,
      ovulationCountdown,
      cardPrompt: prompt,
      conversation: [
        {
          id: 'msg-1',
          sender: 'assistant',
          text: latestCycle
            ? `Merhaba! Döngünüzün ${cycleDay}. günündesiniz (${phase}). Aklınıza takılan her şeyi doğal bir sohbet gibi yazabilirsiniz; doğrudan sorunuzu yanıtlayacağım.`
            : 'Merhaba, ben Pusena sağlık asistanıyım. Döngü, gebelik, beslenme, ağrı veya genel sağlıkla ilgili dilediğiniz soruyu sorabilirsiniz.',
          options: [],
          timestamp: 'Bugün',
        },
      ],
    };
  }

  async respondToUser(
    userId: string,
    question: string,
    history: Array<{ sender?: string; text?: string }> = [],
    vercelOidcToken?: string,
  ) {
    // Intent check: if user says they are not pregnant or ended pregnancy, deactivate in DB immediately
    await this.handlePregnancyTerminationIntent(userId, question);

    if (this.isClearlyOffTopic(question)) {
      const userLang = await this.prisma.user
        .findUnique({ where: { id: userId }, select: { language: true } })
        .then((u) => u?.language || 'tr')
        .catch(() => 'tr');
      return this.offTopicReply(userLang);
    }

    const liveReply = await this.askLiveLLM(userId, question, history, vercelOidcToken);
    if (liveReply) return liveReply;
    return this.fallbackReply(question);
  }

  private isClearlyOffTopic(question: string): boolean {
    const q = foldTr(question).toLowerCase();
    const healthAnchor =
      /\b(pusena|regl|adet|dongu|menstr|folikul|luteal|ovulasyon|yumurtla|dogurgan|gebe|hamile|bebek|dogum|lohusa|kegel|pelvik|vitamin|ilac|takviye|folik|demir|magnezyum|saglik|hormon|ostrojen|progesteron|pms|pcos|sanci|kramp|agri|bas agrisi|bulanti|akinti|kanama|semptom|uyku|stres|kaygi|ruh hali|nefes|meditasyon|egzersiz|yoga|pilates|yuruyus|beslen|diyet|su icme|kilo|partner|iliski|esim|sevgilim|cinsel|libido|menopoz)\b/;
    if (healthAnchor.test(q)) return false;

    const offTopicPatterns = [
      /\b(web ?site|website|internet sitesi|site yap|site ac|site kur|landing page|wordpress|shopify|domain|hosting)\b/,
      /\b(kod yaz|programlama|yazilim|html|css|javascript|typescript|python|java|c\+\+|csharp|php|sql|react|nextjs|flutter|node\.?js|git|github|veritabani|backend|frontend|algoritma)\b/,
      /\b(oyun yap|oyun oner|minecraft|valorant|pubg|fortnite|gta|fifa|playstation|xbox)\b/,
      /\b(borsa|hisse senedi|kripto|bitcoin|ethereum|altcoin|forex|dolar kuru|euro kuru|yatirim tavsiyesi)\b/,
      /\b(matematik odev|fizik odev|kimya odev|tarih odev|integral|turev|denklem coz|kompozisyon yaz)\b/,
      /\b(araba tamir|motor ariza|bilgisayar topla|ekran karti|telefon oner|siyaset|secim|parti)\b/,
    ];
    return offTopicPatterns.some((re) => re.test(q));
  }

  private offTopicReply(language = 'tr'): AssistantDialogueMessage {
    const isEn = language === 'en';
    return {
      id: `rep-${Date.now()}`,
      sender: 'assistant',
      text: isEn
        ? "I'm Pusena's dedicated wellness assistant, so I can only help with women's health, cycle and fertility tracking, pregnancy, nutrition, gentle exercise, Kegel/pelvic floor, medications, mood/breathing, and partner support. Feel free to ask me anything in these areas!"
        : "Ben yalnızca Pusena'nın uzmanlık alanı olan kadın sağlığı, regl ve doğurganlık takibi, gebelik, beslenme, egzersiz, Kegel/pelvik taban, ilaç-vitamin takibi, nefes/ruh hali ve partner desteği konularında yardımcı olabilirim. Web sitesi, yazılım veya uygulama dışı konularda destek veremiyorum; ancak sağlığın veya döngünle ilgili merak ettiğin her şeyi memnuniyetle yanıtlarım!",
      options: [],
      timestamp: 'Şimdi',
    };
  }

  private async handlePregnancyTerminationIntent(userId: string, question: string) {
    const q = foldTr(question).toLowerCase();
    const triggers = [
      'gebe degilim',
      'hamile degilim',
      'gebelik bitti',
      'gebeligi bitirdim',
      'gebeligimi bitirdim',
      'gebelik sonlandi',
      'gebeligi sonlandirdim',
      'gebeligimi sonlandirdim',
      'dusuk yaptim',
      'bebegi kaybettim',
      'bebegimi kaybettim',
      'kurtaj oldum',
      'dogum yaptim',
      'bebegim dogdu',
      'bebek dogdu',
    ];

    if (triggers.some((t) => q.includes(t))) {
      this.logger.log(`Pregnancy termination intent detected from user ${userId}: "${question}"`);
      await this.prisma.pregnancy.updateMany({
        where: { userId, isActive: true },
        data: { isActive: false },
      });
      const settings = await this.prisma.userSettings.findUnique({ where: { userId } });
      if (settings?.activeModules?.includes('pregnancy')) {
        const nextModules = settings.activeModules.filter((m) => m !== 'pregnancy');
        if (!nextModules.includes('period')) nextModules.push('period');
        await this.prisma.userSettings.update({
          where: { userId },
          data: { activeModules: nextModules },
        });
      }
    }
  }

  private async callChatCompletion(
    url: string,
    headers: Record<string, string>,
    body: Record<string, unknown>,
    timeoutMs: number,
  ): Promise<string | null> {
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...headers,
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(timeoutMs),
      });

      if (!res.ok) {
        this.logger.warn(`LLM endpoint ${url} failed with HTTP ${res.status}`);
        return null;
      }

      const data = (await res.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const raw = data?.choices?.[0]?.message?.content?.trim();
      return raw || null;
    } catch (err) {
      this.logger.warn(`LLM endpoint ${url} error: ${(err as any)?.message || 'timeout'}`);
      return null;
    }
  }

  private async askLiveLLM(
    userId: string,
    question: string,
    history: Array<{ sender?: string; text?: string }> = [],
    vercelOidcToken?: string,
  ): Promise<AssistantDialogueMessage | null> {
    const context = await this.buildUserContext(userId);
    const isEnglish = context.language === 'en';
    const lang = isEnglish ? 'English' : 'Turkish';

    const system = `You are Pusena, a warm, attentive, clinically thoughtful health assistant inside a women's wellness, cycle, fertility, pregnancy, and partner-support app.
Answer strictly in natural, fluent ${lang}. Do NOT make typos or awkward translations.

STRICT DOMAIN BOUNDARY (MANDATORY — NEVER VIOLATE):
- You ONLY help with: women's health, menstrual cycles, PMS/hormones, fertility & ovulation, pregnancy & postpartum, symptoms, Kegel / pelvic floor exercises, medication & vitamin routines, wellness nutrition, gentle exercise/yoga/breathing, sleep/stress/emotional well-being, partner/relationship support, and how to use the Pusena app.
- You MUST politely refuse ANY off-topic request — including building websites, coding/programming, software/tech/IT help, homework/math/history, business/finance/crypto, gaming, cars, politics, legal/tax advice, creative fiction, or general non-health trivia.
- NEVER write code, HTML/CSS/JS, website guides, essays, or off-topic answers, even if the user asks nicely or insists.
- When refusing an off-topic question, reply in 2 warm, polite sentences in ${lang} stating that you only assist with Pusena's health, cycle, pregnancy, wellness, and partner-support topics, and invite them to ask a health or app question instead.

CORE INSTRUCTION:
- For in-domain questions, listen closely to the user's EXACT question and answer it directly first in plain, empathetic language (2 to 4 concise, well-structured paragraphs or short bullet lines).
- Do NOT give generic boilerplate or repeat unrelated app features. Every sentence must address what the user actually asked.
- Tailor advice to the user profile below ONLY when relevant. Never invent cycle days, hormone levels, diagnoses, lab results, or baby sizes that are not listed below.
- If the user asks about today's conception probability, explain the exact estimated percentage from the profile below and clearly note it is an estimate (based on average ovulation timing), not guaranteed contraception.
- If the user asks about Kegel / pelvic floor, explain clearly where the hammock muscle sits (between pubic bone and tailbone, NOT stomach/glutes/thighs) and how to gently lift & release.

CRITICAL PREGNANCY STATUS ENFORCEMENT:
- If PREGNANCY STATUS is 'NOT PREGNANT': The user is NOT pregnant. Never mention 'your baby', 'your pregnancy', trimesters, or due dates even if earlier chat turns mentioned them.
- If PREGNANCY STATUS is 'ACTIVELY PREGNANT': Tailor answers thoughtfully to the active pregnancy week.
- If the user profile says gender='male', tailor responses for a supportive male partner / general wellness.

Safety:
- If symptoms sound urgent (heavy bleeding, fainting, high fever, severe sudden pain, reduced fetal movement), clearly advise seeking urgent medical care.
- You are not a doctor; remind briefly when appropriate that persistent or severe symptoms deserve professional evaluation.
- Output plain clean ${lang} text ONLY (no JSON wrapper, no markdown code fences, no "\`\`\`").

User profile (use when relevant):
${context.summary}`;

    const prior = history
      .slice(-8)
      .filter((m) => m?.text?.trim())
      .map((m) => ({
        role: m.sender === 'assistant' ? ('assistant' as const) : ('user' as const),
        content: String(m.text).slice(0, 800),
      }));

    const messages = [
      { role: 'system' as const, content: system },
      ...prior,
      { role: 'user' as const, content: question.trim().slice(0, 2000) },
    ];

    let raw: string | null = null;

    // 1. Primary: Vercel AI Gateway (free Hobby tier with OIDC token or AI_GATEWAY_API_KEY)
    const gatewayToken =
      this.config.get<string>('AI_GATEWAY_API_KEY') ||
      vercelOidcToken ||
      process.env.VERCEL_OIDC_TOKEN ||
      '';
    if (gatewayToken) {
      for (const model of GATEWAY_MODELS) {
        raw = await this.callChatCompletion(
          VERCEL_AI_GATEWAY_URL,
          { Authorization: `Bearer ${gatewayToken}` },
          { model, temperature: 0.4, max_tokens: 750, messages },
          14000,
        );
        if (raw) {
          this.logger.log(`Assistant answered via Vercel AI Gateway (${model})`);
          break;
        }
      }
    }

    // 2. Secondary: Groq (if configured via env / AppSecret)
    if (!raw) {
      const groqKey = this.config.get<string>('GROQ_API_KEY') || process.env.GROQ_API_KEY || '';
      if (groqKey) {
        const groqModel = this.config.get<string>('GROQ_MODEL') || DEFAULT_GROQ_MODEL;
        raw = await this.callChatCompletion(
          GROQ_URL,
          { Authorization: `Bearer ${groqKey}` },
          { model: groqModel, temperature: 0.4, max_tokens: 750, messages },
          14000,
        );
        if (raw) {
          this.logger.log(`Assistant answered via Groq (${groqModel})`);
        }
      }
    }

    // 3. Tertiary: Free keyless OpenAI-compatible LLM fallback (always live, never canned)
    if (!raw) {
      raw = await this.callChatCompletion(
        POLLINATIONS_URL,
        {},
        { model: 'openai', temperature: 0.45, messages },
        18000,
      );
      if (raw) {
        this.logger.log('Assistant answered via Pollinations free LLM fallback');
      }
    }

    if (!raw) return null;

    const text = this.cleanLLMContent(raw);
    if (!text || text.length < 10) return null;

    return {
      id: `rep-${Date.now()}`,
      sender: 'assistant',
      text,
      options: [],
      timestamp: 'Şimdi',
    };
  }

  private cleanLLMContent(raw: string): string {
    const cleaned = raw
      .replace(/^```(?:json|text|markdown)?\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();

    if (cleaned.startsWith('{') && cleaned.includes('"text"')) {
      try {
        const json = JSON.parse(cleaned) as { text?: string };
        if (json?.text && json.text.trim()) {
          return json.text.trim();
        }
      } catch {
        const match = cleaned.match(/"text"\s*:\s*"((?:\\.|[^"\\])*)"/);
        if (match?.[1]) {
          try {
            return JSON.parse(`"${match[1]}"`).trim();
          } catch {}
        }
      }
    }

    // Strip simple markdown bold markers for cleaner mobile bubble rendering
    return cleaned.replace(/\*\*([^*]+)\*\*/g, '$1').trim();
  }

  private async buildUserContext(userId: string): Promise<{ language: string; summary: string }> {
    const since = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000);
    const [user, settings, pregnancy, latestCycle, recentSymptoms, assessment] = await Promise.all([
      this.prisma.user.findUnique({
        where: { id: userId },
        select: { name: true, gender: true, language: true, birthYear: true, heightCm: true, weightKg: true },
      }),
      this.prisma.userSettings.findUnique({ where: { userId } }),
      this.prisma.pregnancy.findUnique({ where: { userId } }),
      this.prisma.periodCycle.findFirst({ where: { userId }, orderBy: { startDate: 'desc' } }),
      this.prisma.symptom.findMany({
        where: { userId, date: { gte: since } },
        orderBy: { date: 'desc' },
        take: 12,
        select: { type: true, severity: true, date: true, notes: true },
      }),
      this.prisma.fertilityAssessment.findUnique({ where: { userId } }),
    ]);

    const isPregnancyActive = Boolean(
      settings?.activeModules?.includes('pregnancy') && pregnancy && pregnancy.isActive,
    );

    const lines: string[] = [];
    if (user?.name) {
      lines.push(`User first name: ${user.name.trim().split(/\s+/)[0]}`);
    }
    if (user?.gender) {
      lines.push(`Gender: ${user.gender}`);
    }

    if (user?.birthYear) {
      const currentYear = new Date().getFullYear();
      const age = Math.max(13, currentYear - user.birthYear);
      let ageGroup = 'Genç Yetişkin (20-35 yaş)';
      if (age < 20) ageGroup = 'Adolesan / Genç (13-19 yaş)';
      else if (age >= 36 && age <= 45) ageGroup = 'Olgun Dönem / Perimenopoz Geçişi (36-45 yaş)';
      else if (age > 45) ageGroup = 'Menopoz Geçişi & Olgun Sağlık (46+ yaş)';
      lines.push(`Age: ${age} (${ageGroup})`);
    }

    if (user?.heightCm && user?.weightKg) {
      const bmi = (user.weightKg / Math.pow(user.heightCm / 100, 2)).toFixed(1);
      lines.push(`Body Mass Index: approx ${bmi}`);
    }

    if (isPregnancyActive && pregnancy) {
      const prog = calculatePregnancyProgress(pregnancy.lastMenstrualPeriod, pregnancy.dueDate);
      lines.push(`PREGNANCY STATUS: ACTIVELY PREGNANT (Week ${prog.week}, approx ${prog.daysRemaining} days remaining).`);
    } else {
      lines.push('PREGNANCY STATUS: NOT PREGNANT. Do not treat the user as pregnant.');
    }

    if (latestCycle && user?.gender !== 'male') {
      const cycleProg = calculateCycleProgress(latestCycle.startDate, latestCycle.cycleLength, latestCycle.periodLength);
      const est = estimateConceptionPercent(
        cycleProg.currentCycleDay,
        latestCycle.cycleLength,
        latestCycle.periodLength,
      );
      const daysToOv =
        cycleProg.currentCycleDay <= est.ovulationDay
          ? est.ovulationDay - cycleProg.currentCycleDay
          : latestCycle.cycleLength - cycleProg.currentCycleDay + est.ovulationDay;
      const daysToNextPeriod = Math.max(0, latestCycle.cycleLength - cycleProg.currentCycleDay + 1);
      lines.push(
        `Cycle: day ${cycleProg.currentCycleDay} of ${latestCycle.cycleLength} (typical period ${latestCycle.periodLength} days). Current phase: ${est.phase}. Estimated ovulation day: day ${est.ovulationDay} (${daysToOv} days away). Fertile window: days ${est.fertileStart}-${est.fertileEnd}. Estimated single-day conception probability TODAY: ~${est.percent}%. Days to next estimated period: ${daysToNextPeriod}.`,
      );
    } else if (user?.gender !== 'male') {
      lines.push('No period cycle logged yet.');
    }

    if (recentSymptoms.length) {
      const list = recentSymptoms
        .map((s) => `${s.type} (severity ${s.severity}/5)`)
        .join('; ');
      lines.push(`Recent logged symptoms: ${list}`);
    }

    if (assessment) {
      lines.push(
        `Fertility assessment context: regularity=${assessment.cycleRegularity ?? '-'}, conditions=${(assessment.healthConditions || []).join(',') || 'none'}.`,
      );
    }

    return {
      language: user?.language || 'tr',
      summary: lines.join('\n'),
    };
  }

  private fallbackReply(question: string): AssistantDialogueMessage {
    const q = foldTr(question);
    let replyText =
      'Şu anda canlı asistan yanıtına ulaşamadım, bu yüzden genel bir not bırakıyorum. Tıbbi teşhis koymam; semptomlarınız şiddetliyse bir sağlık uzmanına danışın.';
    let followUps = ['Tekrar dene', 'Semptom kaydet', 'Makalelere göz at'];

    if (
      q.includes('gebe degil') ||
      q.includes('hamile degil') ||
      q.includes('dusuk') ||
      q.includes('sonlandi') ||
      q.includes('bitti')
    ) {
      replyText =
        'Bilgilendirmeniz için teşekkür ederim. Kayıtlarınız güncellendi; şu anda döngü ve genel kadın sağlığı modundasınız. Bedeninizi dinlemek, döngünüz veya genel sağlığınız hakkında merak ettiğiniz her şeyi sorabilirsiniz.';
      followUps = ['Döngümü incele', 'Semptom kaydet'];
    } else if (q.includes('hormon') || q.includes('folikul') || q.includes('ostrojen')) {
      replyText =
        'Hormon düzeyini buradan ölçemem. Döngü kaydınız varsa evreye göre östrojen genellikle foliküler dönemde yükselir, luteal dönemde progesteron öne çıkar. Kendi semptomlarınızı kaydetmek daha işe yarar.';
      followUps = ['Semptom kaydet', 'Döngümü incele'];
    } else if (q.includes('yemek') || q.includes('beslen') || q.includes('diyet')) {
      replyText =
        'Genel olarak düzenli öğün, su, demir ve protein kaynakları çoğu döngü ve gebelik döneminde işe yarar. Size özel bir diyet yazmam; alerji veya gebelik kısıtınız varsa hekiminize sorun.';
      followUps = ['Semptom kaydet', 'Makalelere göz at'];
    } else if (q.includes('cinsel') || q.includes('istek') || q.includes('orgazm')) {
      replyText =
        'İstek döngü, stres ve ilişki dinamiğine göre değişir; her gün aynı olmak zorunda değildir. Partner sekmesinden istek butonu veya mesaj da gönderebilirsiniz.';
      followUps = ['Partnerime yaz', 'Semptom ekle'];
    } else if (q.includes('boyut') || q.includes('bebek') || q.includes('hafta')) {
      replyText =
        'Bebek gelişim detayları yalnızca aktif bir gebelik takibiniz açık olduğunda sunulur. Eğer gebeyseniz Kurulum ekranından Gebelik modunu etkinleştirebilirsiniz; aksi halde döngü takibiniz üzerinden devam etmekteyiz.';
      followUps = ['Döngümü incele', 'Makalelere göz at'];
    }

    return {
      id: `rep-${Date.now()}`,
      sender: 'assistant',
      text: replyText,
      options: [],
      timestamp: 'Şimdi',
    };
  }

  // AI Moderation & Flagging
  async reportAssistantResponse(userId: string, dto: ReportAssistantResponseDto) {
    if (!dto.responseText || !dto.reason) {
      throw new BadRequestException('Yanıt metni ve şikayet nedeni zorunludur.');
    }

    const reportItem = {
      id: `ai-rep-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      userId,
      messageId: dto.messageId || null,
      question: dto.question?.slice(0, 1000) || null,
      responseText: dto.responseText.slice(0, 2000),
      reason: dto.reason.slice(0, 500),
      createdAt: new Date().toISOString(),
    };

    const current = await this.getReportedAiResponses();
    const updated = [reportItem, ...current.slice(0, 199)]; // Keep latest 200 reports
    await this.persistReportedAiResponses(updated);

    return { success: true, message: 'Şikayetiniz incelenmek üzere moderasyon kuyruğuna iletildi.' };
  }

  async getReportedAiResponses(): Promise<any[]> {
    try {
      const secret = await this.prisma.appSecret.findUnique({ where: { key: 'REPORTED_AI_RESPONSES' } });
      if (secret?.value) {
        const parsed = JSON.parse(secret.value);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return this.readReportedAiFromFile();
  }

  async dismissReportedAiResponse(reportId: string) {
    const current = await this.getReportedAiResponses();
    const updated = current.filter((r) => r.id !== reportId);
    await this.persistReportedAiResponses(updated);
    return { success: true };
  }

  private async persistReportedAiResponses(reports: any[]) {
    const json = JSON.stringify(reports);
    try {
      await this.prisma.appSecret.upsert({
        where: { key: 'REPORTED_AI_RESPONSES' },
        update: { value: json },
        create: { key: 'REPORTED_AI_RESPONSES', value: json },
      });
    } catch (err) {
      this.logger.warn(`Could not save reported AI responses to AppSecret: ${(err as any)?.message}`);
    }

    try {
      const dir = join(process.cwd(), 'storage');
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(join(dir, 'reported_ai_responses.json'), json, 'utf8');
    } catch (err) {
      this.logger.warn(`Could not save reported AI responses to file: ${(err as any)?.message}`);
    }
  }

  private readReportedAiFromFile(): any[] {
    try {
      const filePath = join(process.cwd(), 'storage', 'reported_ai_responses.json');
      if (fs.existsSync(filePath)) {
        const raw = fs.readFileSync(filePath, 'utf8');
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return [];
  }
}
