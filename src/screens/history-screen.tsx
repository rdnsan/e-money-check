import React, { useEffect, useState } from 'react'
import {
  ActivityIndicator,
  Alert,
  Animated,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native'
import NfcManager from 'react-native-nfc-manager'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { RootStackScreenProps } from '../navigators/type'
// import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { MandiriReader } from '../helpers/mandiri-reader' // Import the reader

const getTransactionIcon = type => {
  const icons = {
    'Top Up': 'cash-plus',
    Tol: 'car',
    Parkir: 'parking',
    Transjakarta: 'bus',
    Retail: 'store',
    'Commuter Line': 'train',
    MRT: 'subway-variant',
    LRT: 'train-variant',
  }
  return icons[type] || 'cart'
}

const HistoryScreen = ({ navigation }: RootStackScreenProps<'History'>) => {
  const safeAreaInsets = useSafeAreaInsets()
  const [nfcSupported, setNfcSupported] = useState(null)
  const [nfcEnabled, setNfcEnabled] = useState(null)
  const [scanning, setScanning] = useState(false)
  const [balance, setBalance] = useState(null)
  const [cardNumber, setCardNumber] = useState(null)
  const [transactions, setTransactions] = useState([])
  const [activeTab, setActiveTab] = useState('scan')
  const [lastScanTime, setLastScanTime] = useState(null)

  const pulseAnim = useState(new Animated.Value(1))[0]
  const fadeAnim = useState(new Animated.Value(0))[0]

  useEffect(() => {
    initNfc()

    return () => {
      cleanupNfc()
    }
  }, [])

  useEffect(() => {
    if (scanning) {
      startPulseAnimation()
    } else {
      pulseAnim.setValue(1)
    }
  }, [pulseAnim, scanning])

  const initNfc = async () => {
    await checkNfcSupport()
    await checkNfcEnabled()
  }

  const cleanupNfc = async () => {
    try {
      await NfcManager.cancelTechnologyRequest()
    } catch (error) {
      console.log('Cleanup error:', error)
    }
  }

  const checkNfcSupport = async () => {
    try {
      const supported = await NfcManager.isSupported()
      setNfcSupported(supported)
      if (supported) {
        await NfcManager.start()
      }
    } catch (ex) {
      console.warn('NFC Support Check Error:', ex)
      setNfcSupported(false)
    }
  }

  const checkNfcEnabled = async () => {
    try {
      const enabled = await NfcManager.isEnabled()
      setNfcEnabled(enabled)
    } catch (ex) {
      console.warn('NFC Enabled Check Error:', ex)
      setNfcEnabled(false)
    }
  }

  const startPulseAnimation = () => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.2,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    ).start()
  }

  const readEMoneyCard = async () => {
    if (!nfcSupported) {
      Alert.alert('Error', 'NFC tidak didukung di perangkat ini')
      return
    }

    if (!nfcEnabled) {
      Alert.alert('NFC Tidak Aktif', 'Silakan aktifkan NFC terlebih dahulu', [
        { text: 'Batal', style: 'cancel' },
        { text: 'Buka Pengaturan', onPress: openNfcSettings },
      ])
      return
    }

    setScanning(true)

    try {
      // Read e-money Mandiri card using the real reader
      console.log('Starting e-money Mandiri scan...')
      const result = await MandiriReader.readCard()

      console.log('Read result:', result)

      if (result.success) {
        setBalance(result.balance)
        setCardNumber(result.cardNumber)
        setTransactions(result.transactions)
        setLastScanTime(new Date())

        // Animate the balance card
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }).start()

        Alert.alert(
          'Berhasil!',
          `Kartu berhasil dibaca\nSaldo: ${formatCurrency(result.balance)}`
        )
      }
    } catch (error) {
      console.error('Read e-money error:', error)

      let errorMessage = 'Gagal membaca kartu. '

      if (
        error.message.includes('cancelled') ||
        error.message.includes('canceled')
      ) {
        errorMessage += 'Scan dibatalkan.'
      } else if (error.message.includes('timeout')) {
        errorMessage += 'Timeout. Pastikan kartu tetap ditempelkan.'
      } else if (error.message.includes('Tag was lost')) {
        errorMessage += 'Kartu terlepas terlalu cepat.'
      } else {
        errorMessage += 'Pastikan ini adalah kartu e-money Mandiri.'
      }

      Alert.alert('Error', errorMessage)
    } finally {
      setScanning(false)
    }
  }

  const formatCurrency = amount => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(amount)
  }

  const openNfcSettings = () => {
    NfcManager.goToNfcSetting()
  }

  const StatusCard = () => (
    <View style={styles.statusCard}>
      <View style={styles.statusRow}>
        <View style={styles.statusItem}>
          <Text style={styles.statusLabel}>NFC Support</Text>
          <View style={styles.statusIndicator}>
            {nfcSupported === null ? (
              <ActivityIndicator size="small" color="#3b82f6" />
            ) : nfcSupported ? (
              <>
                {/* <Icon name="check-circle" size={20} color="#10b981" /> */}
                <Text style={[styles.statusText, { color: '#10b981' }]}>
                  Supported
                </Text>
              </>
            ) : (
              <>
                {/* <Icon name="close-circle" size={20} color="#ef4444" /> */}
                <Text style={[styles.statusText, { color: '#ef4444' }]}>
                  Not Supported
                </Text>
              </>
            )}
          </View>
        </View>

        <View style={styles.statusItem}>
          <Text style={styles.statusLabel}>NFC Status</Text>
          <View style={styles.statusIndicator}>
            {nfcEnabled === null ? (
              <ActivityIndicator size="small" color="#3b82f6" />
            ) : nfcEnabled ? (
              <>
                {/* <Icon name="wifi" size={20} color="#10b981" /> */}
                <Text style={[styles.statusText, { color: '#10b981' }]}>
                  Enabled
                </Text>
              </>
            ) : (
              <>
                {/* <Icon name="wifi-off" size={20} color="#ef4444" /> */}
                <Text style={[styles.statusText, { color: '#ef4444' }]}>
                  Disabled
                </Text>
              </>
            )}
          </View>
        </View>
      </View>

      {!nfcEnabled && nfcSupported && (
        <TouchableOpacity
          style={styles.settingsButton}
          onPress={openNfcSettings}
        >
          {/* <Icon name="cog" size={20} color="#fff" /> */}
          <Text style={styles.settingsButtonText}>Buka Pengaturan NFC</Text>
        </TouchableOpacity>
      )}

      {nfcEnabled && nfcSupported && (
        <View style={styles.infoBox}>
          {/* <Icon name="information" size={16} color="#3b82f6" /> */}
          <Text style={styles.infoText}>
            Tempelkan kartu e-money Mandiri di belakang ponsel
          </Text>
        </View>
      )}
    </View>
  )

  const ScanView = () => (
    <ScrollView style={styles.scanContainer}>
      <StatusCard />

      <View style={styles.scanArea}>
        <Animated.View
          style={[
            styles.cardIconContainer,
            { transform: [{ scale: pulseAnim }] },
          ]}
        >
          {/* <Icon 
          name={scanning ? "credit-card-scan" : "credit-card-wireless"} 
          size={80} 
          color={scanning ? '#3b82f6' : '#94a3b8'} 
        /> */}
        </Animated.View>

        <Text style={styles.scanTitle}>
          {scanning ? 'Mendeteksi Kartu...' : 'Siap Membaca Kartu'}
        </Text>
        <Text style={styles.scanSubtitle}>
          {scanning
            ? 'Tahan kartu di belakang ponsel hingga selesai'
            : 'Tekan tombol "Scan Kartu" dan tempelkan kartu e-money Mandiri'}
        </Text>

        {scanning && (
          <View style={styles.scanningIndicator}>
            <ActivityIndicator size="large" color="#3b82f6" />
            <Text style={styles.scanningText}>Membaca data...</Text>
          </View>
        )}
      </View>

      <TouchableOpacity
        style={[styles.scanButton, scanning && styles.scanButtonActive]}
        onPress={readEMoneyCard}
        disabled={scanning}
      >
        {/* <Icon name="cellphone-nfc" size={24} color="#fff" /> */}
        <Text style={styles.scanButtonText}>
          {scanning ? 'Scanning...' : 'Scan Kartu'}
        </Text>
      </TouchableOpacity>

      {balance !== null && (
        <Animated.View style={[styles.balanceCard, { opacity: fadeAnim }]}>
          <View style={styles.balanceHeader}>
            {/* <Icon name="wallet" size={24} color="#10b981" /> */}
            <Text style={styles.balanceLabel}>Saldo E-Money</Text>
          </View>
          <Text style={styles.balanceAmount}>{formatCurrency(balance)}</Text>
          <Text style={styles.cardNumber}>{cardNumber}</Text>
          {lastScanTime && (
            <Text style={styles.lastScan}>
              Terakhir update: {lastScanTime.toLocaleString('id-ID')}
            </Text>
          )}
        </Animated.View>
      )}

      {transactions.length > 0 && (
        <View style={styles.quickStats}>
          <Text style={styles.quickStatsTitle}>Statistik Cepat</Text>
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{transactions.length}</Text>
              <Text style={styles.statLabel}>Transaksi</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>
                {transactions.filter(t => t.isDebit).length}
              </Text>
              <Text style={styles.statLabel}>Pengeluaran</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>
                {transactions.filter(t => !t.isDebit).length}
              </Text>
              <Text style={styles.statLabel}>Top Up</Text>
            </View>
          </View>
        </View>
      )}
    </ScrollView>
  )

  const TransactionView = () => (
    <ScrollView style={styles.transactionContainer}>
      <View style={styles.transactionHeader}>
        <Text style={styles.transactionTitle}>Riwayat Transaksi</Text>
        {transactions.length > 0 && (
          <Text style={styles.transactionCount}>
            {transactions.length} transaksi
          </Text>
        )}
      </View>

      {transactions.length === 0 ? (
        <View style={styles.emptyState}>
          {/* <Icon name="history" size={60} color="#cbd5e1" /> */}
          <Text style={styles.emptyText}>Belum ada riwayat transaksi</Text>
          <Text style={styles.emptySubtext}>
            Scan kartu untuk melihat riwayat transaksi Anda
          </Text>
        </View>
      ) : (
        <>
          {transactions.map((trx, index) => (
            <View key={trx.id} style={styles.transactionItem}>
              <View style={styles.transactionIconContainer}>
                {/* <Icon 
                name={getTransactionIcon(trx.type)} 
                size={24} 
                color={trx.isDebit ? '#ef4444' : '#10b981'} 
              /> */}
              </View>
              <View style={styles.transactionLeft}>
                <Text style={styles.transactionType}>{trx.type}</Text>
                <Text style={styles.transactionLocation}>{trx.location}</Text>
                <Text style={styles.transactionDate}>
                  {trx.date} • {trx.time}
                </Text>
              </View>
              <View style={styles.transactionRight}>
                <Text
                  style={[
                    styles.transactionAmount,
                    trx.isDebit ? styles.debit : styles.credit,
                  ]}
                >
                  {trx.isDebit ? '-' : '+'} {formatCurrency(trx.amount)}
                </Text>
                {trx.balanceAfter > 0 && (
                  <Text style={styles.balanceAfterText}>
                    Sisa: {formatCurrency(trx.balanceAfter)}
                  </Text>
                )}
              </View>
            </View>
          ))}
        </>
      )}
    </ScrollView>
  )

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          {/* <Icon name="credit-card-wireless" size={28} color="#3b82f6" /> */}
          <Text style={styles.headerTitle}>E-Money Checker</Text>
        </View>
        <TouchableOpacity
          onPress={checkNfcEnabled}
          style={styles.refreshButton}
        >
          {/* <Icon name="refresh" size={20} color="#fff" /> */}
        </TouchableOpacity>
      </View>

      <View style={styles.tabBar}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'scan' && styles.tabActive]}
          onPress={() => setActiveTab('scan')}
        >
          {/* <Icon name="credit-card-scan" size={20} color={activeTab === 'scan' ? '#3b82f6' : '#64748b'} /> */}
          <Text
            style={[
              styles.tabText,
              activeTab === 'scan' && styles.tabTextActive,
            ]}
          >
            Scan Kartu
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tab, activeTab === 'history' && styles.tabActive]}
          onPress={() => setActiveTab('history')}
        >
          {/* <Icon name="history" size={20} color={activeTab === 'history' ? '#3b82f6' : '#64748b'} /> */}
          <Text
            style={[
              styles.tabText,
              activeTab === 'history' && styles.tabTextActive,
            ]}
          >
            Riwayat
          </Text>
          {transactions.length > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{transactions.length}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      <View style={styles.content}>
        {activeTab === 'scan' ? <ScanView /> : <TransactionView />}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    paddingTop: Platform.OS === 'ios' ? 50 : 20,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1e293b',
  },
  refreshButton: {
    padding: 10,
    backgroundColor: '#3b82f6',
    borderRadius: 8,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    gap: 8,
    position: 'relative',
  },
  tabActive: {
    borderBottomWidth: 3,
    borderBottomColor: '#3b82f6',
  },
  tabText: {
    fontSize: 16,
    color: '#64748b',
    fontWeight: '500',
  },
  tabTextActive: {
    color: '#3b82f6',
    fontWeight: '600',
  },
  badge: {
    position: 'absolute',
    top: 8,
    right: 20,
    backgroundColor: '#ef4444',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  badgeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  content: {
    flex: 1,
  },
  statusCard: {
    backgroundColor: '#fff',
    margin: 16,
    padding: 16,
    borderRadius: 12,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statusItem: {
    flex: 1,
    alignItems: 'center',
  },
  statusLabel: {
    fontSize: 12,
    color: '#64748b',
    marginBottom: 8,
    fontWeight: '500',
  },
  statusIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusText: {
    fontSize: 14,
    fontWeight: '600',
  },
  settingsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#3b82f6',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    marginTop: 16,
    gap: 8,
  },
  settingsButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#eff6ff',
    padding: 12,
    borderRadius: 8,
    marginTop: 16,
    gap: 8,
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    color: '#1e40af',
  },
  scanContainer: {
    flex: 1,
    padding: 16,
  },
  scanArea: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  cardIconContainer: {
    marginBottom: 24,
  },
  scanTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: 8,
  },
  scanSubtitle: {
    fontSize: 14,
    color: '#64748b',
    textAlign: 'center',
    paddingHorizontal: 20,
  },
  scanningIndicator: {
    marginTop: 20,
    alignItems: 'center',
  },
  scanningText: {
    marginTop: 12,
    fontSize: 14,
    color: '#3b82f6',
    fontWeight: '600',
  },
  scanButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#3b82f6',
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 12,
    marginTop: 20,
    gap: 12,
    ...Platform.select({
      ios: {
        shadowColor: '#3b82f6',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
      },
      android: {
        elevation: 4,
      },
    }),
  },
  scanButtonActive: {
    backgroundColor: '#2563eb',
  },
  scanButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  balanceCard: {
    backgroundColor: '#fff',
    padding: 24,
    borderRadius: 12,
    marginTop: 24,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
      },
      android: {
        elevation: 4,
      },
    }),
  },
  balanceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  balanceLabel: {
    fontSize: 16,
    color: '#64748b',
    fontWeight: '600',
  },
  balanceAmount: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#10b981',
    marginBottom: 8,
  },
  cardNumber: {
    fontSize: 16,
    color: '#94a3b8',
    letterSpacing: 2,
    marginBottom: 8,
  },
  lastScan: {
    fontSize: 12,
    color: '#94a3b8',
    fontStyle: 'italic',
  },
  quickStats: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 12,
    marginTop: 16,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  quickStatsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 16,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#3b82f6',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#64748b',
  },
  transactionContainer: {
    flex: 1,
    padding: 16,
  },
  transactionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  transactionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1e293b',
  },
  transactionCount: {
    fontSize: 14,
    color: '#64748b',
    fontWeight: '500',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#64748b',
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#94a3b8',
    marginTop: 8,
    textAlign: 'center',
    paddingHorizontal: 40,
  },
  transactionItem: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    alignItems: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  transactionIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  transactionLeft: {
    flex: 1,
  },
  transactionType: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 4,
  },
  transactionLocation: {
    fontSize: 14,
    color: '#64748b',
    marginBottom: 4,
  },
  transactionDate: {
    fontSize: 12,
    color: '#94a3b8',
  },
  transactionRight: {
    alignItems: 'flex-end',
  },
  transactionAmount: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  debit: {
    color: '#ef4444',
  },
  credit: {
    color: '#10b981',
  },
  balanceAfterText: {
    fontSize: 11,
    color: '#94a3b8',
  },
})

export default HistoryScreen
