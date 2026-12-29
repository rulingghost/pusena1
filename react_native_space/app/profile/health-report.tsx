import React, { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';
import { useAuth } from '@/src/contexts/AuthContext';
import { useDoctorSummary, type DoctorSummary } from '@/src/api/bloomClient';
import { loadMedications } from '@/src/notifications/bloomAlerts';
import { LoadingScreen } from '@/src/components/LoadingScreen';
import { EditorialScreen, EditorialSectionHeader } from '@/src/components/ScreenShell';
import { RevealView, SpringButton, triggerHaptic } from '@/src/components/MotionKit';

const DISCLAIMER =
  'TIBBİ SORUMLULUK REDDİ: Bu belge Pusena uygulamasında kullanıcının kendi girdiği kişisel sağlık kayıtlarından üretilmiştir. ' +
  'Eksik, hatalı veya güncel olmayan veri içerebilir. Pusena ve geliştiricileri tıbbi teşhis, reçete veya acil durum kararı vermez; ' +
  'uzman hekim muayenesinin yerine geçmez. Sunulan özet yalnızca hekim görüşmesine hazırlık ve bilgi amaçlıdır. ' +
  'Kullanıcı, paylaştığı bilgilerin doğruluğundan bizzat sorumludur.';

function esc(s: string) {
  if (!s) return '';
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function buildHtml(data: DoctorSummary, meds: { name: string; dosage: string; times: string[] }[]) {
  const p = data.profile;
  const currentYear = new Date().getFullYear();
  const age = p.birthYear ? currentYear - p.birthYear : null;
  const preg = data.pregnancy;

  let bmiText = '';
  if (p.heightCm && p.weightKg && p.heightCm > 0) {
    const heightM = p.heightCm / 100;
    const bmi = (p.weightKg / (heightM * heightM)).toFixed(1);
    let category = 'Normal';
    if (parseFloat(bmi) < 18.5) category = 'Zayıf';
    else if (parseFloat(bmi) >= 25 && parseFloat(bmi) < 30) category = 'Fazla kilolu';
    else if (parseFloat(bmi) >= 30) category = 'Obez';
    bmiText = ` · VKİ: ${bmi} (${category})`;
  }

  const reportDateFormatted = new Date(data.generatedAt).toLocaleDateString('tr-TR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const reportId = `PSN-${Math.abs(data.generatedAt.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0) * 107).toString().slice(0, 6)}`;

  const cycles =
    data.cycle.lastCycles.length > 0
      ? data.cycle.lastCycles
          .map(
            (c) => `
        <tr>
          <td><span class="date-badge">${esc(c.startDate)}</span></td>
          <td>${c.endDate ? `<span class="date-badge">${esc(c.endDate)}</span>` : '<span class="muted">Devam ediyor</span>'}</td>
          <td><strong>${c.cycleLength} gün</strong></td>
          <td><strong>${c.periodLength} gün</strong></td>
        </tr>`,
          )
          .join('')
      : '<tr><td colspan="4" class="text-center muted">Kayıtlı döngü verisi bulunmamaktadır.</td></tr>';

  const severityBadge = (sev: number) => {
    if (sev <= 2) return `<span class="sev-tag sev-low">Hafif (${sev}/5)</span>`;
    if (sev === 3) return `<span class="sev-tag sev-mid">Orta (${sev}/5)</span>`;
    return `<span class="sev-tag sev-high">Şiddetli (${sev}/5)</span>`;
  };

  const symptoms =
    data.symptoms.recent.length > 0
      ? data.symptoms.recent
          .slice(0, 15)
          .map(
            (s) => `
        <tr>
          <td><span class="date-badge">${esc(s.date)}</span></td>
          <td><strong>${esc(s.type)}</strong></td>
          <td>${severityBadge(s.severity)}</td>
          <td>${s.notes ? esc(s.notes) : '<span class="muted">—</span>'}</td>
        </tr>`,
          )
          .join('')
      : '<tr><td colspan="4" class="text-center muted">Son 90 günde kaydedilmiş semptom bulunmamaktadır.</td></tr>';

  const topChips =
    data.symptoms.top.length > 0
      ? data.symptoms.top
          .map(
            (s) => `
        <div class="symptom-stat-card">
          <div class="symptom-stat-name">${esc(s.type)}</div>
          <div class="symptom-stat-count">${s.count} kez kaydedildi</div>
          <div class="symptom-stat-sub">En yüksek: ${s.maxSeverity}/5 · Son: ${esc(s.lastDate)}</div>
        </div>`,
          )
          .join('')
      : '<div class="muted">Öne çıkan semptom kaydı bulunmuyor.</div>';

  const medCards =
    meds.length > 0
      ? meds
          .map(
            (m) => `
        <div class="med-item">
          <div class="med-name">${esc(m.name)} <span class="med-dosage">(${esc(m.dosage)})</span></div>
          <div class="med-times">Hatırlatma saatleri: ${esc(m.times.join(', '))}</div>
        </div>`,
          )
          .join('')
      : '<div class="muted">Uygulamada kayıtlı ilaç veya takviye bulunmamaktadır.</div>';

  return `<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="utf-8"/>
  <title>Pusena Doktor Muayene Raporu</title>
  <style>
    @page { size: A4; margin: 14mm 12mm; }
    * { box-sizing: border-box; }
    body {
      font-family: Georgia, "Times New Roman", serif;
      color: #261C1B;
      background: #FFFFFF;
      margin: 0;
      padding: 0;
      font-size: 11px;
      line-height: 1.5;
    }
    .sans {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    }
    .header-banner {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding-bottom: 12px;
      border-bottom: 2px solid #C85A6A;
      margin-bottom: 14px;
    }
    .brand-title {
      font-size: 24px;
      font-weight: 700;
      color: #C85A6A;
      letter-spacing: -0.3px;
      margin: 0;
    }
    .brand-sub {
      font-size: 9.5px;
      font-weight: 600;
      color: #6E5C5A;
      letter-spacing: 0.7px;
      text-transform: uppercase;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    }
    .report-meta {
      text-align: right;
      font-size: 10px;
      color: #6E5C5A;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    }
    .report-badge {
      display: inline-block;
      background: #FDF4F2;
      color: #9A3B49;
      font-weight: 700;
      padding: 3px 8px;
      border-radius: 6px;
      font-size: 9.5px;
      margin-bottom: 4px;
      border: 1px solid #EED5D8;
    }
    .patient-card {
      background: #FAF6F2;
      border: 1px solid #E9DDD7;
      border-radius: 10px;
      padding: 10px 14px;
      margin-bottom: 14px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 10px;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    }
    .patient-name { font-size: 14px; font-weight: 700; color: #261C1B; }
    .patient-details { font-size: 10.5px; color: #5C4B49; }
    .stat-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 10px;
      margin-bottom: 16px;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    }
    .stat-box {
      background: #FFFFFF;
      border: 1px solid #E9DDD7;
      border-radius: 10px;
      padding: 10px;
      text-align: center;
    }
    .stat-val { font-size: 16px; font-weight: 800; color: #C85A6A; margin-bottom: 2px; }
    .stat-label { font-size: 9px; font-weight: 600; color: #6E5C5A; text-transform: uppercase; }
    .section-title {
      font-size: 11px;
      font-weight: 700;
      color: #261C1B;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      border-bottom: 1.5px solid #F1E8E4;
      padding-bottom: 4px;
      margin-top: 14px;
      margin-bottom: 8px;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .section-title::before {
      content: "";
      display: inline-block;
      width: 4px;
      height: 12px;
      background: #C85A6A;
      border-radius: 2px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 12px;
      font-size: 10px;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    }
    th {
      background: #FDF4F2;
      color: #9A3B49;
      font-weight: 700;
      text-align: left;
      padding: 7px 10px;
      border: 1px solid #EED5D8;
    }
    td { padding: 6px 10px; border: 1px solid #E9DDD7; color: #3D3130; }
    tr:nth-child(even) td { background: #FCFAF8; }
    .text-center { text-align: center; }
    .muted { color: #8F7F7D; font-style: italic; }
    .date-badge {
      font-family: monospace;
      color: #4D3F3D;
      background: #F4ECE7;
      padding: 2px 5px;
      border-radius: 4px;
    }
    .sev-tag { font-size: 9px; font-weight: 700; padding: 2px 6px; border-radius: 12px; display: inline-block; }
    .sev-low { background: #EDF7F2; color: #2D6A4F; border: 1px solid #B7E4C7; }
    .sev-mid { background: #FEF6E7; color: #9C5A14; border: 1px solid #F6D59A; }
    .sev-high { background: #FDECEC; color: #9E2A2B; border: 1px solid #F5B8B8; }
    .top-symptoms-wrap {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 8px;
      margin-bottom: 12px;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    }
    .symptom-stat-card { background: #FAF6F2; border: 1px solid #E9DDD7; border-radius: 8px; padding: 8px 10px; }
    .symptom-stat-name { font-weight: 700; font-size: 11px; color: #261C1B; }
    .symptom-stat-count { color: #C85A6A; font-weight: 700; font-size: 10px; }
    .symptom-stat-sub { font-size: 9px; color: #6E5C5A; margin-top: 2px; }
    .med-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 8px;
      margin-bottom: 12px;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    }
    .med-item { background: #FAF6F2; border: 1px solid #E9DDD7; border-radius: 8px; padding: 8px 12px; }
    .med-name { font-weight: 700; font-size: 11px; color: #261C1B; }
    .med-dosage { color: #6E5C5A; font-weight: normal; }
    .med-times { font-size: 10px; color: #5C4B49; margin-top: 2px; }
    .preg-banner {
      background: #FEF8EC;
      border: 1px solid #F2D7A4;
      border-radius: 10px;
      padding: 10px 14px;
      margin-bottom: 14px;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    }
    .preg-title { font-weight: 700; color: #8A5316; font-size: 12px; margin-bottom: 4px; }
    .preg-text { font-size: 10.5px; color: #6B4214; line-height: 1.5; }
    .doctor-notes-box {
      border: 1.5px dashed #CFC0BA;
      border-radius: 10px;
      padding: 12px;
      margin-top: 14px;
      background: #FCFAF8;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    }
    .doctor-notes-title { font-weight: 700; color: #5C4B49; font-size: 10px; text-transform: uppercase; margin-bottom: 8px; }
    .rule-lines { height: 38px; border-bottom: 1px solid #E2D5CF; margin-bottom: 12px; }
    .doctor-sign-row { display: flex; justify-content: space-between; margin-top: 10px; font-size: 9px; color: #6E5C5A; }
    .disclaimer-box {
      margin-top: 16px;
      padding: 8px 12px;
      background: #F4ECE7;
      border-radius: 6px;
      font-size: 8px;
      color: #5C4B49;
      line-height: 1.45;
      text-align: justify;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    }
    .footer-line {
      margin-top: 10px;
      text-align: center;
      font-size: 8px;
      color: #8F7F7D;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    }
  </style>
</head>
<body>
  <div class="header-banner">
    <div>
      <h1 class="brand-title">Pusena</h1>
      <div class="brand-sub">Kadın sağlığı ve döngü takip özeti</div>
    </div>
    <div class="report-meta">
      <div class="report-badge">DOKTOR MUAYENE ÖZETİ</div>
      <div><strong>Rapor no:</strong> ${reportId}</div>
      <div><strong>Tarih:</strong> ${reportDateFormatted}</div>
    </div>
  </div>

  <div class="patient-card">
    <div>
      <div class="patient-name">${esc(p.name)}</div>
      <div class="patient-details">
        ${age ? `Yaş: ${age}` : 'Yaş: Belirtilmedi'} ·
        ${p.heightCm ? `Boy: ${p.heightCm} cm` : 'Boy: —'} ·
        ${p.weightKg ? `Kilo: ${p.weightKg} kg` : 'Kilo: —'}
        ${bmiText}
      </div>
    </div>
    <div style="text-align: right; font-size: 10px; color: #6E5C5A;">
      <div>Kaynak: Kişisel uygulama kayıtları</div>
      <div>Gizlilik: Kişisel sağlık verisi</div>
    </div>
  </div>

  <div class="stat-grid">
    <div class="stat-box">
      <div class="stat-val">${data.cycle.averageCycleLength ? `${data.cycle.averageCycleLength} gün` : '—'}</div>
      <div class="stat-label">Ortalama döngü</div>
    </div>
    <div class="stat-box">
      <div class="stat-val">${data.cycle.averagePeriodLength ? `${data.cycle.averagePeriodLength} gün` : '—'}</div>
      <div class="stat-label">Ortalama kanama</div>
    </div>
    <div class="stat-box">
      <div class="stat-val">${data.cycle.totalLogged}</div>
      <div class="stat-label">Kayıtlı döngü</div>
    </div>
    <div class="stat-box">
      <div class="stat-val">${data.symptoms.totalLast90Days}</div>
      <div class="stat-label">90 günlük semptom</div>
    </div>
  </div>

  ${
    preg && preg.isActive
      ? `<div class="preg-banner">
        <div class="preg-title">Aktif gebelik takibi</div>
        <div class="preg-text">
          <strong>Gebelik yaşı:</strong> ${preg.currentWeek}. hafta + ${preg.currentDay} gün ·
          <strong>Tahmini doğum:</strong> ${esc(preg.dueDate)} ·
          <strong>Son adet tarihi:</strong> ${esc(preg.lastMenstrualPeriod)} ·
          <strong>Kalan gün:</strong> ${preg.daysRemaining} gün
          ${preg.babyName ? ` · <strong>Bebek adı:</strong> ${esc(preg.babyName)}` : ''}
        </div>
      </div>`
      : ''
  }

  <div class="section-title">Kayıtlı döngü geçmişi</div>
  <table>
    <thead>
      <tr>
        <th style="width: 25%;">Başlangıç</th>
        <th style="width: 25%;">Bitiş</th>
        <th style="width: 25%;">Döngü süresi</th>
        <th style="width: 25%;">Kanama süresi</th>
      </tr>
    </thead>
    <tbody>${cycles}</tbody>
  </table>

  <div class="section-title">En sık görülen belirtiler (son 90 gün)</div>
  <div class="top-symptoms-wrap">${topChips}</div>

  <div class="section-title">Son semptom kayıtları</div>
  <table>
    <thead>
      <tr>
        <th style="width: 20%;">Tarih</th>
        <th style="width: 28%;">Belirti</th>
        <th style="width: 22%;">Şiddet</th>
        <th style="width: 30%;">Not</th>
      </tr>
    </thead>
    <tbody>${symptoms}</tbody>
  </table>

  <div class="section-title">İlaç, vitamin ve takviyeler</div>
  <div class="med-grid">${medCards}</div>

  ${
    data.assessment &&
    (data.assessment.goal ||
      data.assessment.cycleRegularity ||
      (data.assessment.healthConditions && data.assessment.healthConditions.length > 0))
      ? `<div class="section-title">Genel sağlık değerlendirmesi</div>
      <div class="sans" style="background: #FAF6F2; border: 1px solid #E9DDD7; border-radius: 8px; padding: 8px 12px; margin-bottom: 12px; font-size: 10px; color: #3D3130;">
        ${data.assessment.goal ? `<strong>Amaç:</strong> ${esc(data.assessment.goal)} · ` : ''}
        ${data.assessment.cycleRegularity ? `<strong>Döngü düzeni:</strong> ${esc(data.assessment.cycleRegularity)} · ` : ''}
        <strong>Beyan edilen durumlar:</strong> ${esc((data.assessment.healthConditions || []).join(', ') || 'Belirtilmedi')}
      </div>`
      : ''
  }

  <div class="doctor-notes-box">
    <div class="doctor-notes-title">Hekim muayene notları</div>
    <div class="rule-lines"></div>
    <div class="doctor-sign-row">
      <div>Muayene eden hekim: ____________________________________</div>
      <div>Kaşe / imza: ________________________</div>
    </div>
  </div>

  <div class="disclaimer-box">${esc(DISCLAIMER)}</div>
  <div class="footer-line">Pusena · Hekim görüşmesi için kullanıcı tarafından oluşturulmuştur.</div>
</body>
</html>`;
}

export default function HealthReportScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const { data, isLoading, refetch, isRefetching } = useDoctorSummary();
  const [busy, setBusy] = useState(false);

  const exportPdf = async () => {
    if (!data) return;
    triggerHaptic('medium');
    setBusy(true);
    try {
      const meds = await loadMedications(user?.id);
      const html = buildHtml(data, meds);
      const Print = await import('expo-print');
      const Sharing = await import('expo-sharing');
      const FileSystem = await import('expo-file-system/legacy');

      const { uri } = await Print.printToFileAsync({ html, base64: false });

      const safeName = (data.profile.name || 'Kullanici')
        .trim()
        .replace(/[^a-zA-Z0-9çğıöşüÇĞİÖŞÜ]/g, '_')
        .replace(/_+/g, '_');
      const dateStr = new Date().toISOString().slice(0, 10);
      const targetFilename = `Pusena_Doktor_Raporu_${safeName}_${dateStr}.pdf`;

      const targetUri = `${FileSystem.cacheDirectory || FileSystem.documentDirectory}${targetFilename}`;
      await FileSystem.copyAsync({ from: uri, to: targetUri });

      const can = await Sharing.isAvailableAsync();
      if (can) {
        await Sharing.shareAsync(targetUri, {
          mimeType: 'application/pdf',
          dialogTitle: `Pusena doktor raporu - ${data.profile.name || ''}`,
          UTI: 'com.adobe.pdf',
        });
      } else {
        await Print.printAsync({ html });
      }
    } catch {
      Alert.alert(
        'PDF oluşturulamadı',
        'Cihazda yazdırma veya paylaşım gerçekleştirilemedi. Rapor özetini doğrudan ekrandan hekiminize gösterebilirsiniz.',
      );
    } finally {
      setBusy(false);
    }
  };

  if (isLoading && !data) return <LoadingScreen />;

  const preg = data?.pregnancy;

  return (
    <EditorialScreen
      kicker="Hekim özeti"
      title="Doktor muayene raporu"
      subtitle="Döngü, semptom ve ilaç geçmişiniz tek PDF’te"
      refreshing={isRefetching}
      onRefresh={() => void refetch()}
      rightAction={
        <Pressable
          style={[
            styles.shareBtn,
            { backgroundColor: colors.primary, opacity: busy || !data ? 0.6 : 1 },
          ]}
          onPress={() => void exportPdf()}
          disabled={busy || !data}
          hitSlop={6}
        >
          {busy ? (
            <ActivityIndicator color="#FFFFFF" size="small" />
          ) : (
            <Ionicons name="share-outline" size={19} color="#FFFFFF" />
          )}
        </Pressable>
      }
    >
      <RevealView delay={25}>
        <View style={[styles.heroCard, { backgroundColor: colors.cardElevated, borderColor: colors.border }]}>
          <View style={[styles.heroIconWrap, { backgroundColor: colors.primary + '16' }]}>
            <Ionicons name="document-text-outline" size={26} color={colors.primary} />
          </View>
          <Text style={[styles.heroTitle, { color: colors.text }]}>Görüşmeye hazırlık özeti</Text>
          <Text style={[styles.heroText, { color: colors.textSecondary }]}>
            Döngü günleriniz, son 90 günlük belirti dağılımınız, düzenli ilaçlarınız ve varsa gebelik takibiniz düzenli bir PDF olarak dışa aktarılır.
          </Text>
          <SpringButton
            title={busy ? 'PDF hazırlanıyor...' : 'PDF raporunu indir ve paylaş'}
            icon="download-outline"
            onPress={() => void exportPdf()}
            disabled={busy || !data}
            loading={busy}
            style={styles.pdfBtn}
          />
        </View>
      </RevealView>

      {preg && preg.isActive ? (
        <RevealView delay={60}>
          <EditorialSectionHeader title="Gebelik durumu" />
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.cardTitleRow}>
              <Ionicons name="heart-outline" size={18} color={colors.primary} />
              <Text style={[styles.cardTitle, { color: colors.text }]}>
                {preg.currentWeek}. hafta + {preg.currentDay} gün
              </Text>
            </View>
            <Text style={[styles.cardText, { color: colors.textSecondary }]}>
              Tahmini doğum tarihi: {preg.dueDate}
            </Text>
            {preg.babyName ? (
              <Text style={[styles.cardSub, { color: colors.textMuted }]}>Bebek adı: {preg.babyName}</Text>
            ) : null}
          </View>
        </RevealView>
      ) : null}

      <RevealView delay={95}>
        <EditorialSectionHeader title="Döngü özeti" />
        <View style={[styles.card, { backgroundColor: colors.cardElevated, borderColor: colors.border }]}>
          <View style={styles.metricRow}>
            <View style={[styles.metricBox, { backgroundColor: colors.background, borderColor: colors.border }]}>
              <Text style={[styles.metricNumber, { color: colors.primary }]}>
                {data?.cycle.averageCycleLength ?? '—'}
              </Text>
              <Text style={[styles.metricLabel, { color: colors.textMuted }]}>Ortalama döngü (gün)</Text>
            </View>
            <View style={[styles.metricBox, { backgroundColor: colors.background, borderColor: colors.border }]}>
              <Text style={[styles.metricNumber, { color: colors.floTeal }]}>
                {data?.cycle.averagePeriodLength ?? '—'}
              </Text>
              <Text style={[styles.metricLabel, { color: colors.textMuted }]}>Ortalama kanama (gün)</Text>
            </View>
          </View>
        </View>
      </RevealView>

      <RevealView delay={125}>
        <EditorialSectionHeader title="Sık kaydedilen belirtiler" />
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          {data?.symptoms.top && data.symptoms.top.length > 0 ? (
            data.symptoms.top.map((s, idx) => (
              <View
                key={idx}
                style={[
                  styles.symptomRow,
                  {
                    borderBottomColor: colors.border,
                    borderBottomWidth: idx === data.symptoms.top.length - 1 ? 0 : StyleSheet.hairlineWidth,
                  },
                ]}
              >
                <Text style={[styles.symptomName, { color: colors.text }]}>{s.type}</Text>
                <Text style={[styles.symptomCount, { color: colors.textMuted }]}>{s.count} kayıt</Text>
              </View>
            ))
          ) : (
            <Text style={[styles.cardSub, { color: colors.textMuted }]}>
              Son 90 günde belirti kaydı bulunmuyor.
            </Text>
          )}
        </View>
      </RevealView>

      <Text style={[styles.disclaimer, { color: colors.textMuted }]}>{DISCLAIMER}</Text>
    </EditorialScreen>
  );
}

const styles = StyleSheet.create({
  shareBtn: {
    width: 38,
    height: 38,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroCard: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 20,
    alignItems: 'center',
    marginBottom: 18,
  },
  heroIconWrap: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  heroTitle: {
    fontSize: 17,
    fontFamily: Fonts.serifSemiBold,
    marginBottom: 6,
  },
  heroText: {
    fontSize: 13,
    fontFamily: Fonts.sansRegular,
    lineHeight: 19,
    textAlign: 'center',
    marginBottom: 16,
  },
  pdfBtn: {
    alignSelf: 'stretch',
  },
  card: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 15,
    gap: 6,
    marginBottom: 14,
  },
  cardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cardTitle: {
    fontSize: 15,
    fontFamily: Fonts.sansBold,
  },
  cardText: {
    fontSize: 13.5,
    fontFamily: Fonts.sansRegular,
    lineHeight: 20,
  },
  cardSub: {
    fontSize: 12.5,
    fontFamily: Fonts.sansRegular,
  },
  metricRow: {
    flexDirection: 'row',
    gap: 10,
  },
  metricBox: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 10,
    borderRadius: 14,
    borderWidth: 1,
  },
  metricNumber: {
    fontSize: 24,
    fontFamily: Fonts.serifBold,
  },
  metricLabel: {
    fontSize: 11.5,
    fontFamily: Fonts.sansMedium,
    textAlign: 'center',
    marginTop: 3,
  },
  symptomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 9,
  },
  symptomName: {
    fontSize: 14,
    fontFamily: Fonts.sansSemiBold,
  },
  symptomCount: {
    fontSize: 12.5,
    fontFamily: Fonts.sansMedium,
  },
  disclaimer: {
    fontSize: 10.5,
    fontFamily: Fonts.sansRegular,
    lineHeight: 16,
    paddingHorizontal: 2,
    marginTop: 8,
  },
});
