import 'dart:convert';
import 'package:flutter/material.dart';
import '../../services/employee_service.dart';

class EmployeeAttendanceHistoryPage extends StatefulWidget {
  const EmployeeAttendanceHistoryPage({super.key});

  @override
  State<EmployeeAttendanceHistoryPage> createState() =>
      _EmployeeAttendanceHistoryPageState();
}

class _EmployeeAttendanceHistoryPageState
    extends State<EmployeeAttendanceHistoryPage> {
  bool _loading = true;
  String? _error;
  List<Map<String, dynamic>> _items = [];
  
  // Chọn tháng/năm
  int _selectedMonth = DateTime.now().month;
  int _selectedYear = DateTime.now().year;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });

    try {
      print('🔄 [AttendanceHistory] Đang load tháng $_selectedMonth/$_selectedYear');
      
      final dynamic raw = await EmployeeService.getMyAttendance(
        month: _selectedMonth,
        year: _selectedYear,
      );

      print('✅ [AttendanceHistory] Service trả về: ${raw.runtimeType}, length: ${raw is List ? raw.length : 'N/A'}');
      
      // Service đã trả về List rồi, không cần extract nữa
      List<Map<String, dynamic>> items = [];
      if (raw is List) {
        items = raw
            .where((e) => e is Map)
            .map<Map<String, dynamic>>((e) => Map<String, dynamic>.from(e as Map))
            .toList();
        print('📊 [AttendanceHistory] Đã convert ${items.length} bản ghi từ List');
        
        // Kiểm tra ngày của các bản ghi để đảm bảo đúng tháng
        if (items.isNotEmpty) {
          final firstDate = items.first['work_date']?.toString() ?? 'N/A';
          final lastDate = items.last['work_date']?.toString() ?? 'N/A';
          print('📅 [AttendanceHistory] Ngày đầu: $firstDate, Ngày cuối: $lastDate');
          
          // Filter lại để đảm bảo chỉ lấy đúng tháng/năm
          final filteredItems = items.where((item) {
            final workDate = item['work_date']?.toString();
            if (workDate == null) return false;
            final date = DateTime.tryParse(workDate);
            if (date == null) return false;
            return date.month == _selectedMonth && date.year == _selectedYear;
          }).toList();
          
          if (filteredItems.length != items.length) {
            print('⚠️ [AttendanceHistory] Filter: ${items.length} -> ${filteredItems.length} bản ghi');
            items = filteredItems;
          }
        }
      } else {
        print('⚠️ [AttendanceHistory] Service không trả về List, type: ${raw.runtimeType}');
        // Fallback: thử extract
        items = _extractAttendanceList(raw);
        print('📊 [AttendanceHistory] Đã extract ${items.length} bản ghi (fallback)');
      }

      // Sắp xếp: mới -> cũ
      items.sort((a, b) {
        final da = DateTime.tryParse((a['work_date'] ?? '').toString()) ??
            DateTime.fromMillisecondsSinceEpoch(0);
        final db = DateTime.tryParse((b['work_date'] ?? '').toString()) ??
            DateTime.fromMillisecondsSinceEpoch(0);
        return db.compareTo(da);
      });

      setState(() {
        _items = items;
        _loading = false;
      });
    } catch (e) {
      setState(() {
        _error = 'Không tải được lịch sử: $e';
        _loading = false;
      });
    }
  }

  /// Lấy List<Map<String,dynamic>> từ raw (List / Map / String JSON)
  List<Map<String, dynamic>> _extractAttendanceList(dynamic raw) {
    print('🔍 [extractAttendanceList] Input type: ${raw.runtimeType}');
    
    List list = [];

    if (raw is List) {
      list = raw;
      print('✅ [extractAttendanceList] Lấy từ List: ${list.length} items');
    } else if (raw is Map) {
      // Ưu tiên lấy từ 'data' field (theo format ApiResponse.success)
      if (raw['data'] is List) {
        list = raw['data'] as List;
        print('✅ [extractAttendanceList] Lấy từ Map.data: ${list.length} items');
      } else if (raw['success'] == true && raw['data'] is List) {
        list = raw['data'] as List;
        print('✅ [extractAttendanceList] Lấy từ Map.success.data: ${list.length} items');
      } else {
        // Thử các field khác
        final dynamic data = raw['items'] ?? raw['result'] ?? raw['payload'];
        if (data is List) {
          list = data;
          print('✅ [extractAttendanceList] Lấy từ Map.other: ${list.length} items');
        } else {
          print('⚠️ [extractAttendanceList] Map không có data List, keys: ${raw.keys}');
        }
      }
    } else if (raw is String) {
      try {
        final decoded = jsonDecode(raw);
        if (decoded is List) {
          list = decoded;
          print('✅ [extractAttendanceList] Lấy từ String JSON List: ${list.length} items');
        } else if (decoded is Map && decoded['data'] is List) {
          list = decoded['data'];
          print('✅ [extractAttendanceList] Lấy từ String JSON Map.data: ${list.length} items');
        }
      } catch (e) {
        print('❌ [extractAttendanceList] Lỗi parse JSON: $e');
      }
    } else {
      print('⚠️ [extractAttendanceList] Unknown type: ${raw.runtimeType}');
    }

    // Ép từng phần tử về Map<String,dynamic>
    final result = list
        .where((e) => e is Map)
        .map<Map<String, dynamic>>((e) => Map<String, dynamic>.from(e as Map))
        .toList();
    
    print('📋 [extractAttendanceList] Final result: ${result.length} items');
    if (result.isNotEmpty) {
      // Log ngày đầu tiên để kiểm tra
      final firstDate = result.first['work_date']?.toString() ?? 'N/A';
      print('📅 [extractAttendanceList] Ngày đầu tiên: $firstDate');
    }
    
    return result;
  }

  // Hiển thị dialog chọn tháng/năm
  Future<void> _showMonthYearPicker() async {
    final monthNames = [
      'Tháng 1', 'Tháng 2', 'Tháng 3', 'Tháng 4', 'Tháng 5', 'Tháng 6',
      'Tháng 7', 'Tháng 8', 'Tháng 9', 'Tháng 10', 'Tháng 11', 'Tháng 12'
    ];
    
    int tempMonth = _selectedMonth;
    int tempYear = _selectedYear;
    
    // Tạo danh sách năm (từ 2020 đến năm hiện tại + 1)
    final currentYear = DateTime.now().year;
    final years = List.generate(currentYear - 2019, (i) => 2020 + i);
    
    await showDialog(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Chọn tháng/năm'),
        content: StatefulBuilder(
          builder: (context, setDialogState) {
            return Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                // Chọn tháng
                const Text('Tháng:', style: TextStyle(fontWeight: FontWeight.bold)),
                const SizedBox(height: 8),
                DropdownButton<int>(
                  value: tempMonth,
                  isExpanded: true,
                  items: List.generate(12, (index) {
                    return DropdownMenuItem(
                      value: index + 1,
                      child: Text(monthNames[index]),
                    );
                  }),
                  onChanged: (value) {
                    if (value != null) {
                      setDialogState(() {
                        tempMonth = value;
                      });
                    }
                  },
                ),
                const SizedBox(height: 16),
                // Chọn năm
                const Text('Năm:', style: TextStyle(fontWeight: FontWeight.bold)),
                const SizedBox(height: 8),
                DropdownButton<int>(
                  value: tempYear,
                  isExpanded: true,
                  items: years.map((year) {
                    return DropdownMenuItem(
                      value: year,
                      child: Text(year.toString()),
                    );
                  }).toList(),
                  onChanged: (value) {
                    if (value != null) {
                      setDialogState(() {
                        tempYear = value;
                      });
                    }
                  },
                ),
              ],
            );
          },
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: const Text('Hủy'),
          ),
          ElevatedButton(
            onPressed: () {
              Navigator.pop(context);
              // Cập nhật state và load ngay
              setState(() {
                _selectedMonth = tempMonth;
                _selectedYear = tempYear;
                _items = []; // Clear dữ liệu cũ
                _loading = true;
              });
              // Load dữ liệu mới
              _load();
            },
            style: ElevatedButton.styleFrom(
              backgroundColor: Colors.indigo.shade600,
            ),
            child: const Text('Chọn', style: TextStyle(color: Colors.white)),
          ),
        ],
      ),
    );
  }

  // ---------------- UI helpers ---------------- 
  String _fmtDate(String? iso) {
    if (iso == null || iso.isEmpty) return 'N/A';
    final d = DateTime.tryParse(iso);
    if (d == null) return iso;
    final wd = ['Chủ nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'][d.weekday % 7];
    final dd = d.day.toString().padLeft(2, '0');
    final mm = d.month.toString().padLeft(2, '0');
    final yyyy = d.year.toString();
    return '$wd, $dd/$mm/$yyyy';
  }

  String _fmtTime(String? iso) {
    if (iso == null) return '—';
    final d = DateTime.tryParse(iso);
    if (d == null) return '—';
    final hh = d.hour.toString().padLeft(2, '0');
    final mm = d.minute.toString().padLeft(2, '0');
    return '$hh:$mm';
  }

  String _fmtHours(dynamic v) {
    if (v == null) return '0h';
    try {
      final n = (v is num) ? v.toDouble() : double.parse(v.toString());
      return n.toStringAsFixed(n.truncateToDouble() == n ? 0 : 1) + 'h';
    } catch (_) {
      return v.toString();
    }
  }

  String _translateStatus(String? status) {
    switch ((status ?? '').toLowerCase()) {
      case 'working':
        return 'Đang làm việc';
      case 'completed':
        return 'Hoàn thành';
      case 'absent':
        return 'Vắng mặt';
      case 'late':
        return 'Đi trễ';
      default:
        return status ?? '—';
    }
  }

  Color _statusColor(String? status) {
    switch ((status ?? '').toLowerCase()) {
      case 'working':
        return Colors.blue.shade600;
      case 'completed':
        return Colors.green.shade700;
      case 'late':
      case 'đi trễ':
        return Colors.orange.shade700;
      case 'absent':
      case 'vắng mặt':
        return Colors.red.shade700;
      default:
        return Colors.grey.shade700;
    }
  }

  IconData _typeIcon(String? workType) {
    switch ((workType ?? '').toUpperCase()) {
      case 'OVERTIME':
        return Icons.bolt_rounded;
      case 'WEEKEND':
        return Icons.weekend_rounded;
      case 'HOLIDAY':
        return Icons.celebration_rounded;
      case 'ABSENT':
        return Icons.cancel_outlined;
      default:
        return Icons.work_history_rounded;
    }
  }

  // ---------------- UI ---------------- 
  @override
  Widget build(BuildContext context) {
    final monthNames = [
      'Tháng 1', 'Tháng 2', 'Tháng 3', 'Tháng 4', 'Tháng 5', 'Tháng 6',
      'Tháng 7', 'Tháng 8', 'Tháng 9', 'Tháng 10', 'Tháng 11', 'Tháng 12'
    ];
    
    return Scaffold(
      appBar: AppBar(
        title: const Text('Lịch sử chấm công'),
        backgroundColor: Colors.indigo.shade600,
        foregroundColor: Colors.white,
        actions: [
          IconButton(onPressed: _load, icon: const Icon(Icons.refresh)),
        ],
      ),
      body: Column(
        children: [
          // Chọn tháng/năm
          Container(
            padding: const EdgeInsets.all(16),
            color: Colors.grey.shade100,
            child: Row(
              children: [
                const Icon(Icons.calendar_today, color: Colors.indigo),
                const SizedBox(width: 8),
                Text(
                  'Tháng/Năm:',
                  style: TextStyle(
                    fontSize: 16,
                    fontWeight: FontWeight.w600,
                    color: Colors.grey.shade700,
                  ),
                ),
                const Spacer(),
                InkWell(
                  onTap: _showMonthYearPicker,
                  child: Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 16,
                      vertical: 8,
                    ),
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(8),
                      border: Border.all(color: Colors.indigo.shade300),
                    ),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Text(
                          '${monthNames[_selectedMonth - 1]}/$_selectedYear',
                          style: TextStyle(
                            fontSize: 16,
                            fontWeight: FontWeight.w600,
                            color: Colors.indigo.shade700,
                          ),
                        ),
                        const SizedBox(width: 8),
                        Icon(
                          Icons.arrow_drop_down,
                          color: Colors.indigo.shade700,
                        ),
                      ],
                    ),
                  ),
                ),
              ],
            ),
          ),
          
          // Danh sách
          Expanded(
            child: _loading
                ? const Center(child: CircularProgressIndicator())
                : _error != null
                    ? Center(
                        child: Padding(
                          padding: const EdgeInsets.all(24),
                          child: Column(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Icon(Icons.error_outline,
                                  size: 40, color: Colors.red.shade400),
                              const SizedBox(height: 12),
                              Text(_error!, textAlign: TextAlign.center),
                              const SizedBox(height: 16),
                              ElevatedButton.icon(
                                onPressed: _load,
                                icon: const Icon(Icons.refresh),
                                label: const Text('Thử lại'),
                              )
                            ],
                          ),
                        ),
                      )
                    : RefreshIndicator(
                        onRefresh: _load,
                        child: _items.isEmpty
                            ? ListView(
                                children: [
                                  const SizedBox(height: 120),
                                  Center(
                                    child: Column(
                                      children: [
                                        Icon(
                                          Icons.inbox_outlined,
                                          size: 64,
                                          color: Colors.grey.shade400,
                                        ),
                                        const SizedBox(height: 16),
                                        Text(
                                          'Chưa có bản ghi chấm công',
                                          style: TextStyle(
                                            fontSize: 16,
                                            color: Colors.grey.shade600,
                                          ),
                                        ),
                                        const SizedBox(height: 8),
                                        Text(
                                          'Tháng $_selectedMonth/$_selectedYear',
                                          style: TextStyle(
                                            fontSize: 14,
                                            color: Colors.grey.shade500,
                                          ),
                                        ),
                                      ],
                                    ),
                                  ),
                                ],
                              )
                            : ListView.separated(
                                padding: const EdgeInsets.all(12),
                                itemCount: _items.length,
                                separatorBuilder: (_, __) =>
                                    const SizedBox(height: 8),
                                itemBuilder: (context, index) {
                                  final it = _items[index];
                                  final workDate =
                                      _fmtDate(it['work_date']?.toString());
                                  final inTime = _fmtTime(it['check_in']?.toString());
                                  final outTime =
                                      _fmtTime(it['check_out']?.toString());
                                  final hours = _fmtHours(it['total_hours']);
                                  final status = (it['status'] ?? '').toString();
                                  final note = (it['note'] ?? '').toString();
                                  final workType =
                                      (it['work_type'] ?? 'NORMAL').toString();

                                  return Card(
                                    shape: RoundedRectangleBorder(
                                        borderRadius: BorderRadius.circular(14)),
                                    elevation: 1.5,
                                    child: ListTile(
                                      leading: CircleAvatar(
                                        radius: 22,
                                        backgroundColor: Colors.indigo.shade50,
                                        child: Icon(
                                          _typeIcon(workType),
                                          color: Colors.indigo.shade600,
                                        ),
                                      ),
                                      title: Text(
                                        workDate,
                                        style: const TextStyle(
                                            fontWeight: FontWeight.w600),
                                      ),
                                      subtitle: Padding(
                                        padding: const EdgeInsets.only(top: 4),
                                        child: Column(
                                          crossAxisAlignment:
                                              CrossAxisAlignment.start,
                                          children: [
                                            Text('Vào: $inTime   •   Ra: $outTime'),
                                            const SizedBox(height: 2),
                                            Wrap(
                                              spacing: 8,
                                              runSpacing: 4,
                                              crossAxisAlignment: WrapCrossAlignment.center,
                                              children: [
                                                Container(
                                                  padding: const EdgeInsets.symmetric(
                                                      horizontal: 8, vertical: 2),
                                                  decoration: BoxDecoration(
                                                    color: _statusColor(status)
                                                        .withOpacity(.1),
                                                    borderRadius:
                                                        BorderRadius.circular(999),
                                                  ),
                                                  child: Text(
                                                    _translateStatus(status),
                                                    style: TextStyle(
                                                      fontSize: 12,
                                                      color: _statusColor(status),
                                                      fontWeight: FontWeight.w500,
                                                    ),
                                                  ),
                                                ),
                                                if (note.isNotEmpty)
                                                  SizedBox(
                                                    width: MediaQuery.of(context).size.width * 0.5,
                                                    child: Text(
                                                      '• $note',
                                                      style: TextStyle(
                                                        fontSize: 12,
                                                        color: Colors.grey.shade600,
                                                      ),
                                                      maxLines: 2,
                                                      overflow: TextOverflow.ellipsis,
                                                    ),
                                                  ),
                                              ],
                                            )
                                          ],
                                        ),
                                      ),
                                      trailing: Column(
                                        mainAxisAlignment: MainAxisAlignment.center,
                                        children: [
                                          const Icon(Icons.access_time, size: 18),
                                          const SizedBox(height: 2),
                                          Text(
                                            hours,
                                            style: const TextStyle(
                                                fontWeight: FontWeight.bold),
                                          ),
                                        ],
                                      ),
                                    ),
                                  );
                                },
                              ),
                      ),
          ),
        ],
      ),
    );
  }
}
