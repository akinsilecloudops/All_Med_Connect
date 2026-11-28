import React, { useState } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ScrollView } from 'react-native';

export default function NIHMSPatientMobileApp() {
  const [activeTab, setActiveTab] = useState<'id_emr' | 'discovery' | 'reserve' | 'biometric'>('id_emr');
  const [reserveBalance, setReserveBalance] = useState(485000);
  const [biometricVerified, setBiometricVerified] = useState(false);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      <View style={styles.header}>
        <Text style={styles.badge}>PRD Section 8.1 & 11 · React Native Patient App</Text>
        <Text style={styles.headerTitle}>NIHMS Nigeria Mobile</Text>
        <Text style={styles.headerSub}>
          Patient: Chinedu Okafor · ID: NIHMS-NG-2026-00142 · Blood: O+ (Verified)
        </Text>
      </View>

      <View style={styles.tabContainer}>
        {(
          [
            ['id_emr', 'EMR & ID'],
            ['discovery', 'Hospitals'],
            ['reserve', 'Reserve'],
            ['biometric', 'Biometric'],
          ] as const
        ).map(([key, label]) => (
          <TouchableOpacity
            key={key}
            style={[styles.tabButton, activeTab === key && styles.tabButtonActive]}
            onPress={() => setActiveTab(key)}
          >
            <Text style={[styles.tabText, activeTab === key && styles.tabTextActive]}>{label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {activeTab === 'id_emr' && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Longitudinal EMR & Critical Alerts (Module 6.1 & 6.2)</Text>
          <Text style={styles.alertBox}>
            CRITICAL ALLERGY (FR-014): Penicillin / Beta-Lactams (Severe Anaphylaxis)
          </Text>
          <Text style={styles.bodyText}>
            • Hospital A (Lagoon Specialist, Lagos): Essential Hypertension (I10) — Amlodipine 10mg OD{'\n'}
            • Hospital B (Cedarcrest Hospital, Abuja): Cross-hospital cardiology follow-up retrieved via Patient Consent (Workflow C)
          </Text>
          <Text style={styles.metaText}>
            Legally Authorized Representative (Section 6.10): Amaka Okafor (Esq.) · +234 803 990 1122
          </Text>
        </View>
      )}

      {activeTab === 'discovery' && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Hospital Discovery & Resource Matching (Module 6.6)</Text>
          <Text style={styles.bodyText}>
            1. Lagoon Specialist & Trauma Centre (2.4 km) — FULL MATCH{'\n'}
            ICU Beds: 3/12 · Emergency Beds: 6/20 · 1.5T MRI & 64-Slice CT Operational (Updated 30m ago){'\n\n'}
            2. Cedarcrest Multi-Specialty Hospital, Abuja — FULL MATCH{'\n'}
            ICU Beds: 2/8 · Emergency Beds: 4/15 · 64-Slice CT Operational
          </Text>
        </View>
      )}

      {activeTab === 'reserve' && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Emergency Healthcare Reserve (Module 6.9)</Text>
          <Text style={styles.bodyText}>
            Licensed Partner: Sterling HealthTrust (CBN Licensed Partner){'\n'}
            Available Balance: ₦{reserveBalance.toLocaleString()} / Target: ₦750,000
          </Text>
          <TouchableOpacity
            style={styles.primaryButton}
            onPress={() => setReserveBalance((b) => b + 25000)}
          >
            <Text style={styles.primaryButtonText}>+ Fund ₦25,000 via Licensed Partner API (FR-095)</Text>
          </TouchableOpacity>
        </View>
      )}

      {activeTab === 'biometric' && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Biometric Enrollment & Emergency Consent (Module 6.3)</Text>
          <Text style={styles.bodyText}>
            Protected Template: BIO-TPL-9941-OKF (Right Thumb · SHA-256 Protected Hash){'\n'}
            FR-025: No raw fingerprint image stored.{'\n'}
            FR-034: Emergency treatment is never delayed by fingerprint identification.
          </Text>
          <TouchableOpacity
            style={styles.primaryButton}
            onPress={() => setBiometricVerified(true)}
          >
            <Text style={styles.primaryButtonText}>
              {biometricVerified ? '✓ 1:1 Biometric Template Verified (99.6%)' : 'Test 1:1 Fingerprint Verification (FR-026)'}
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F3F6F9' },
  contentContainer: { padding: 20 },
  header: { marginBottom: 16, marginTop: 16 },
  badge: { fontSize: 11, color: '#0E7C8F', fontWeight: 'bold', marginBottom: 4 },
  headerTitle: { fontSize: 22, fontWeight: 'bold', color: '#0F1B2D' },
  headerSub: { fontSize: 12, color: '#55657A', marginTop: 4 },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 4,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E3E8EF',
  },
  tabButton: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 8 },
  tabButtonActive: { backgroundColor: '#0E7C8F' },
  tabText: { fontSize: 11, color: '#55657A', fontWeight: 'bold' },
  tabTextActive: { color: '#FFFFFF' },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E3E8EF',
    marginBottom: 16,
  },
  cardTitle: { fontSize: 15, fontWeight: 'bold', color: '#0F1B2D', marginBottom: 10 },
  alertBox: {
    backgroundColor: '#FEF2F2',
    color: '#991B1B',
    padding: 10,
    borderRadius: 8,
    fontSize: 12,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  bodyText: { fontSize: 12, color: '#334255', lineHeight: 19, marginBottom: 12 },
  metaText: { fontSize: 11, color: '#0E7C8F', fontWeight: 'bold' },
  primaryButton: {
    backgroundColor: '#0E7C8F',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 8,
  },
  primaryButtonText: { color: '#FFFFFF', fontSize: 12, fontWeight: 'bold' },
});
