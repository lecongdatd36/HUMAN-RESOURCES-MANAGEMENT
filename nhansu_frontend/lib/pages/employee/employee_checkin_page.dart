import 'package:flutter/material.dart';
import 'package:mobile_scanner/mobile_scanner.dart';
import '../../services/employee_service.dart';

class EmployeeCheckInPage extends StatefulWidget {
  const EmployeeCheckInPage({super.key});

  @override
  State<EmployeeCheckInPage> createState() => _EmployeeCheckInPageState();
}

class _EmployeeCheckInPageState extends State<EmployeeCheckInPage> {
  bool _isScanning = false;
  String? _resultMessage;

  // ===================================================
  // 🟢 HÀM QUÉT MÃ QR
  // ===================================================
  void _onDetect(BarcodeCapture barcodeCapture) async {
    if (_isScanning) return;
    final String? code = barcodeCapture.barcodes.first.rawValue;

    if (code == null || code.isEmpty) {
      _showMessage('⚠️ QR không hợp lệ');
      return;
    }

    // ✅ CẮT LẤY PHẦN MÃ CUỐI NẾU QR LÀ URL (VD: http://192.168.1.16:3000/api/attendance/scan/QR-IN-XYZ)
    final scanCode = code.split('/').last.trim();

    print('📸 Quét được mã gốc: $code');
    print('🎯 Mã sau khi tách: $scanCode');

    setState(() => _isScanning = true);

    try {
      // ✅ Gửi mã tách được lên API
      final res = await EmployeeService.scanAttendance(scanCode);

      if (res['error'] != null) {
        _showMessage('❌ ${res['error']}');
      } else {
        _showMessage('✅ ${res['message'] ?? 'Chấm công thành công!'}');
      }
    } catch (e) {
      _showMessage('⚠️ Lỗi: $e');
    } finally {
      await Future.delayed(const Duration(seconds: 2));
      setState(() => _isScanning = false);
    }
  }

  // ===================================================
  // 🧭 HIỂN THỊ THÔNG BÁO
  // ===================================================
  void _showMessage(String msg) {
    setState(() => _resultMessage = msg);
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(msg)));
  }

  // ===================================================
  // 🖼️ GIAO DIỆN
  // ===================================================
  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Chấm công bằng QR'),
        backgroundColor: Colors.indigo.shade600,
      ),
      body: Column(
        children: [
          Expanded(
            flex: 4,
            child: MobileScanner(
              onDetect: _onDetect,
              controller: MobileScannerController(
                detectionSpeed: DetectionSpeed.noDuplicates,
              ),
            ),
          ),
          Expanded(
            flex: 2,
            child: Center(
              child:
                  _resultMessage == null
                      ? const Text(
                        '📷 Hướng camera vào mã QR Check-in/Check-out',
                        style: TextStyle(fontSize: 16, color: Colors.grey),
                      )
                      : Text(
                        _resultMessage!,
                        textAlign: TextAlign.center,
                        style: TextStyle(
                          fontSize: 18,
                          color:
                              _resultMessage!.contains('✅')
                                  ? Colors.green.shade700
                                  : Colors.red.shade700,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
            ),
          ),
        ],
      ),
    );
  }
}
