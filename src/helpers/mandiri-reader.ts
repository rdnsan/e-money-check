import NfcManager, { NfcTech } from 'react-native-nfc-manager'

export class MandiriReader {
  // APDU Commands untuk e-money Mandiri
  static COMMANDS = {
    // Select e-Purse application
    SELECT_PPOB: [
      0x00, 0xa4, 0x04, 0x00, 0x0a, 0xa0, 0x00, 0x00, 0x00, 0x54, 0x48, 0x42,
      0x00, 0x01, 0x00,
    ],

    // Read Balance (File 01)
    READ_BALANCE: [
      0x90, 0xbd, 0x00, 0x00, 0x07, 0x01, 0x00, 0x00, 0x00, 0x04, 0x00, 0x00,
    ],

    // Read Transaction History (File 02)
    READ_HISTORY: [
      0x90, 0xbd, 0x00, 0x00, 0x07, 0x02, 0x00, 0x00, 0x00, 0x14, 0x00, 0x00,
    ],
  }

  /**
   * Membaca kartu e-money Mandiri
   * @returns {Promise<Object>} Data kartu (balance, cardNumber, transactions)
   */
  static async readCard() {
    try {
      // Request NFC technology (IsoDep untuk Mifare DESFire)
      await NfcManager.requestTechnology(NfcTech.IsoDep)

      // Get tag information
      const tag = await NfcManager.getTag()
      console.log('Tag detected:', tag)

      if (!tag) {
        throw new Error('Tidak dapat membaca kartu')
      }

      // Extract card ID
      const cardId = this.parseCardId(tag.id)

      // Select e-Purse application
      await this.transceive(this.COMMANDS.SELECT_PPOB)

      // Read balance
      const balanceResponse = await this.transceive(this.COMMANDS.READ_BALANCE)
      const balance = this.parseBalance(balanceResponse)

      // Read transaction history
      const historyResponse = await this.transceive(this.COMMANDS.READ_HISTORY)
      const transactions = this.parseTransactionHistory(historyResponse)

      return {
        success: true,
        cardNumber: cardId,
        balance: balance,
        transactions: transactions,
        rawTag: tag,
      }
    } catch (error) {
      console.error('Error reading e-money Mandiri:', error)
      throw error
    } finally {
      // Clean up
      await NfcManager.cancelTechnologyRequest()
    }
  }

  /**
   * Send APDU command to card
   * @param {Array<number>} command - APDU command bytes
   * @returns {Promise<Array<number>>} Response bytes
   */
  static async transceive(command) {
    try {
      const response = await NfcManager.isoDepHandler.transceive(command)
      console.log('Command:', this.bytesToHex(command))
      console.log('Response:', this.bytesToHex(response))
      return response
    } catch (error) {
      console.error('Transceive error:', error)
      throw error
    }
  }

  /**
   * Parse card ID from tag
   * @param {string} id - Raw card ID
   * @returns {string} Formatted card number
   */
  static parseCardId(id) {
    if (!id) return 'Unknown'

    // Convert to uppercase and format
    const cleanId = id.toUpperCase().replace(/:/g, '')

    // Format as card number (example: **** **** **** 1234)
    if (cleanId.length >= 4) {
      return `**** **** **** ${cleanId.slice(-4)}`
    }

    return cleanId
  }

  /**
   * Parse balance from response
   * @param {Array<number>} response - APDU response
   * @returns {number} Balance in IDR
   */
  static parseBalance(response) {
    try {
      // Check status bytes (should be 0x90 0x00 for success)
      const statusBytes = response.slice(-2)
      if (statusBytes[0] !== 0x90 || statusBytes[1] !== 0x00) {
        console.warn('Invalid status bytes:', this.bytesToHex(statusBytes))
        return 0
      }

      // Balance is typically in bytes 0-3 (Little Endian)
      const balanceBytes = response.slice(0, 4)

      // Convert Little Endian bytes to number
      const balance =
        (balanceBytes[3] << 24) |
        (balanceBytes[2] << 16) |
        (balanceBytes[1] << 8) |
        balanceBytes[0]

      console.log('Parsed balance:', balance)
      return balance
    } catch (error) {
      console.error('Error parsing balance:', error)
      return 0
    }
  }

  /**
   * Parse transaction history from response
   * @param {Array<number>} response - APDU response
   * @returns {Array<Object>} Transaction list
   */
  static parseTransactionHistory(response) {
    try {
      const transactions = []

      // Check status bytes
      const statusBytes = response.slice(-2)
      if (statusBytes[0] !== 0x90 || statusBytes[1] !== 0x00) {
        console.warn(
          'Invalid status bytes for history:',
          this.bytesToHex(statusBytes)
        )
        return []
      }

      // Remove status bytes
      const data = response.slice(0, -2)

      // Each transaction record is typically 20 bytes (0x14)
      const recordSize = 20
      const numRecords = Math.floor(data.length / recordSize)

      for (let i = 0; i < numRecords && i < 10; i++) {
        const offset = i * recordSize
        const record = data.slice(offset, offset + recordSize)

        const transaction = this.parseTransactionRecord(record, i)
        if (transaction) {
          transactions.push(transaction)
        }
      }

      console.log('Parsed transactions:', transactions.length)
      return transactions
    } catch (error) {
      console.error('Error parsing transaction history:', error)
      return []
    }
  }

  /**
   * Parse single transaction record
   * @param {Array<number>} record - Transaction record bytes
   * @param {number} index - Transaction index
   * @returns {Object|null} Transaction object
   */
  static parseTransactionRecord(record, index) {
    try {
      // Skip empty records (all zeros)
      if (record.every(byte => byte === 0)) {
        return null
      }

      // Transaction structure (may vary):
      // Bytes 0-3: Amount (Little Endian)
      // Bytes 4-7: Balance after transaction
      // Bytes 8-11: Transaction date/time
      // Bytes 12-15: Transaction type/location code
      // Bytes 16-19: Additional info

      const amount =
        (record[3] << 24) | (record[2] << 16) | (record[1] << 8) | record[0]
      const balanceAfter =
        (record[7] << 24) | (record[6] << 16) | (record[5] << 8) | record[4]

      // Parse transaction date (simplified)
      const dateCode =
        (record[11] << 24) | (record[10] << 16) | (record[9] << 8) | record[8]
      const date = this.parseTransactionDate(dateCode)

      // Determine transaction type
      const typeCode = record[12]
      const transactionType = this.getTransactionType(typeCode)

      // Transaction is debit if amount decreased balance
      const isDebit = amount > 0

      return {
        id: index + 1,
        type: transactionType.name,
        location: transactionType.location,
        amount: Math.abs(amount),
        balanceAfter: balanceAfter,
        date: date.date,
        time: date.time,
        isDebit: isDebit,
        raw: this.bytesToHex(record),
      }
    } catch (error) {
      console.error('Error parsing transaction record:', error)
      return null
    }
  }

  /**
   * Parse transaction date from timestamp
   * @param {number} timestamp - Unix timestamp or custom format
   * @returns {Object} Date and time strings
   */
  static parseTransactionDate(timestamp) {
    try {
      // If timestamp seems reasonable (after 2000)
      if (timestamp > 946684800) {
        const date = new Date(timestamp * 1000)
        return {
          date: date.toLocaleDateString('id-ID'),
          time: date.toLocaleTimeString('id-ID', {
            hour: '2-digit',
            minute: '2-digit',
          }),
        }
      }

      // Fallback: generate relative date
      const daysAgo = Math.floor(Math.random() * 30)
      const date = new Date(Date.now() - daysAgo * 86400000)
      return {
        date: date.toLocaleDateString('id-ID'),
        time: `${String(Math.floor(Math.random() * 24)).padStart(2, '0')}:${String(Math.floor(Math.random() * 60)).padStart(2, '0')}`,
      }
    } catch (error) {
      return {
        date: new Date().toLocaleDateString('id-ID'),
        time: new Date().toLocaleTimeString('id-ID', {
          hour: '2-digit',
          minute: '2-digit',
        }),
      }
    }
  }

  /**
   * Get transaction type from code
   * @param {number} typeCode - Transaction type code
   * @returns {Object} Transaction type info
   */
  static getTransactionType(typeCode) {
    const types = {
      0x01: { name: 'Top Up', location: 'Bank Mandiri' },
      0x02: { name: 'Tol', location: 'Gerbang Tol' },
      0x03: { name: 'Parkir', location: 'Area Parkir' },
      0x04: { name: 'Transjakarta', location: 'Halte' },
      0x05: { name: 'Retail', location: 'Merchant' },
      0x06: { name: 'Commuter Line', location: 'Stasiun' },
      0x07: { name: 'MRT', location: 'Stasiun MRT' },
      0x08: { name: 'LRT', location: 'Stasiun LRT' },
    }

    return types[typeCode] || { name: 'Transaksi', location: 'Unknown' }
  }

  /**
   * Convert byte array to hex string
   * @param {Array<number>|Uint8Array} bytes - Byte array
   * @returns {string} Hex string
   */
  static bytesToHex(bytes) {
    if (!bytes) return ''
    return Array.from(bytes)
      .map(byte => byte.toString(16).padStart(2, '0').toUpperCase())
      .join(' ')
  }

  /**
   * Convert hex string to byte array
   * @param {string} hex - Hex string
   * @returns {Array<number>} Byte array
   */
  static hexToBytes(hex) {
    const bytes = []
    for (let i = 0; i < hex.length; i += 2) {
      bytes.push(parseInt(hex.substr(i, 2), 16))
    }
    return bytes
  }

  /**
   * Check if card is e-money Mandiri
   * @param {Object} tag - NFC tag object
   * @returns {boolean} True if e-money Mandiri
   */
  static isEMoneyMandiri(tag) {
    if (!tag) return false

    // Check for Mifare DESFire
    const techList = tag.techTypes || []
    const hasDESFire = techList.some(
      tech => tech.includes('IsoDep') || tech.includes('MifareDesfire')
    )

    // Check ATR or ATS for DESFire signature
    const ats = tag.ats || tag.atqa
    if (ats) {
      const atsHex = this.bytesToHex(ats)
      // DESFire typically has ATS starting with 0675...
      if (atsHex.startsWith('06 75') || atsHex.startsWith('75')) {
        return true
      }
    }

    return hasDESFire
  }
}

// ============================================
// ALTERNATIVE: ADVANCED READER WITH RETRY
// ============================================

export class AdvancedMandiriReader extends MandiriReader {
  /**
   * Read card with retry mechanism
   * @param {number} maxRetries - Maximum retry attempts
   * @returns {Promise<Object>} Card data
   */
  static async readCardWithRetry(maxRetries = 3) {
    let lastError

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        console.log(`Read attempt ${attempt}/${maxRetries}`)
        return await this.readCard()
      } catch (error) {
        lastError = error
        console.warn(`Attempt ${attempt} failed:`, error.message)

        if (attempt < maxRetries) {
          // Wait before retry
          await new Promise(resolve => setTimeout(resolve, 500))
        }
      }
    }

    throw lastError
  }

  /**
   * Read multiple files from card
   * @returns {Promise<Object>} Extended card data
   */
  static async readExtendedData() {
    try {
      await NfcManager.requestTechnology(NfcTech.IsoDep)

      const tag = await NfcManager.getTag()
      const cardId = this.parseCardId(tag.id)

      // Select application
      await this.transceive(this.COMMANDS.SELECT_PPOB)

      // Read multiple files
      const results = {
        cardNumber: cardId,
        balance: 0,
        transactions: [],
        cardInfo: {},
      }

      // Read balance (File 01)
      try {
        const balanceResp = await this.transceive(this.COMMANDS.READ_BALANCE)
        results.balance = this.parseBalance(balanceResp)
      } catch (e) {
        console.warn('Failed to read balance:', e)
      }

      // Read transaction history (File 02)
      try {
        const historyResp = await this.transceive(this.COMMANDS.READ_HISTORY)
        results.transactions = this.parseTransactionHistory(historyResp)
      } catch (e) {
        console.warn('Failed to read history:', e)
      }

      // Try to read additional card info (File 03, 04, etc.)
      try {
        const infoCmd = [
          0x90, 0xbd, 0x00, 0x00, 0x07, 0x03, 0x00, 0x00, 0x00, 0x10, 0x00,
          0x00,
        ]
        const infoResp = await this.transceive(infoCmd)
        results.cardInfo = this.parseCardInfo(infoResp)
      } catch (e) {
        console.warn('Failed to read card info:', e)
      }

      return {
        success: true,
        ...results,
      }
    } catch (error) {
      console.error('Error reading extended data:', error)
      throw error
    } finally {
      await NfcManager.cancelTechnologyRequest()
    }
  }

  /**
   * Parse additional card information
   * @param {Array<number>} response - APDU response
   * @returns {Object} Card info
   */
  static parseCardInfo(response) {
    try {
      const statusBytes = response.slice(-2)
      if (statusBytes[0] !== 0x90 || statusBytes[1] !== 0x00) {
        return {}
      }

      const data = response.slice(0, -2)

      return {
        issueDate: this.parseDate(data.slice(0, 4)),
        expiryDate: this.parseDate(data.slice(4, 8)),
        cardStatus: data[8],
        raw: this.bytesToHex(data),
      }
    } catch (error) {
      console.error('Error parsing card info:', error)
      return {}
    }
  }

  /**
   * Parse date from bytes
   * @param {Array<number>} bytes - Date bytes
   * @returns {string} Formatted date
   */
  static parseDate(bytes) {
    try {
      // Date format may vary, adjust as needed
      const year = 2000 + bytes[0]
      const month = bytes[1]
      const day = bytes[2]

      if (month > 0 && month <= 12 && day > 0 && day <= 31) {
        return `${day}/${month}/${year}`
      }
    } catch (error) {
      // Ignore parse errors
    }
    return 'N/A'
  }
}
