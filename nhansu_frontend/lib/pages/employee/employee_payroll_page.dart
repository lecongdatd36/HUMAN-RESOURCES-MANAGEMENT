import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import '../../services/employee_data_service.dart';

class EmployeePayrollPage extends StatefulWidget {
  final Map<String, dynamic> employeeData;
  const EmployeePayrollPage({super.key, required this.employeeData});

  @override
  State<EmployeePayrollPage> createState() => _EmployeePayrollPageState();
}

class _EmployeePayrollPageState extends State<EmployeePayrollPage> {
  Map<String, dynamic>? _payroll;
  String? _error;
  bool _loading = true;

  int _month = DateTime.now().month;
  int _year = DateTime.now().year;

  final _currency = NumberFormat.currency(
    locale: 'vi_VN',
    symbol: '₫',
    decimalDigits: 0,
  );

  String money(num n) => _currency.format(n);

  double _toDouble(dynamic v) {
    if (v == null) return 0;
    if (v is num) return v.toDouble();
    return double.tryParse(v.toString()) ?? 0;
  }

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

    final res = await EmployeeDataService.getMyPayroll(
      month: _month,
      year: _year,
    );

    setState(() {
      _loading = false;
      if (res['error'] != null) {
        _error = res['error'];
        _payroll = {};
      } else {
        _payroll = Map<String, dynamic>.from(res['data'] ?? {});
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    if (_loading) return const Center(child: CircularProgressIndicator());
    if (_error != null) {
      return Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Icon(Icons.error, color: Colors.red, size: 40),
            Text(_error!),
            const SizedBox(height: 10),
            ElevatedButton(onPressed: _load, child: const Text("Thử lại")),
          ],
        ),
      );
    }

    final data = _payroll ?? {};
    final monthLabel = "${_month.toString().padLeft(2, '0')}/$_year";

    // Lương gộp (GROSS) - trước khi trừ
    final grossSalary = _toDouble(data['gross_salary'] ?? data['total_salary']);
    // Lương thực nhận (NET) - sau khi trừ BHXH, BHYT, BHTN, thuế
    final netSalary = _toDouble(data['net_salary'] ?? grossSalary);
    
    final baseSalary = _toDouble(data['base_salary']);
    final seniorityBonus = _toDouble(data['seniority_bonus']);
    final totalHours = _toDouble(data['total_hours']);
    final lateDays = data['late_days'] ?? 0;
    final otDays = data['ot_days'] ?? 0;
    final paymentStatus = data['payment_status'] ?? 'PENDING';
    
    // Các khoản bảo hiểm
    final socialInsurance = _toDouble(data['social_insurance']);
    final healthInsurance = _toDouble(data['health_insurance']);
    final unemploymentInsurance = _toDouble(data['unemployment_insurance']);
    final totalInsurance = socialInsurance + healthInsurance + unemploymentInsurance;
    
    // Thuế TNCN
    final personalIncomeTax = _toDouble(data['personal_income_tax']);

    return Scaffold(
      appBar: AppBar(
        title: const Text("Lương thưởng"),
        backgroundColor: Colors.indigo,
        centerTitle: true,
      ),

      body: RefreshIndicator(
        onRefresh: _load,
        child: ListView(
          padding: const EdgeInsets.all(16),
          children: [
            // HEADER THÁNG
            Card(
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(12),
              ),
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Row(
                  children: [
                    IconButton(
                      icon: const Icon(Icons.chevron_left),
                      onPressed: () {
                        setState(() {
                          if (_month == 1) {
                            _month = 12;
                            _year--;
                          } else {
                            _month--;
                          }
                        });
                        _load();
                      },
                    ),
                    Expanded(
                      child: Center(
                        child: Text(
                          "Tháng $monthLabel",
                          style: const TextStyle(
                            fontSize: 17,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                      ),
                    ),
                    IconButton(
                      icon: const Icon(Icons.chevron_right),
                      onPressed: () {
                        setState(() {
                          if (_month == 12) {
                            _month = 1;
                            _year++;
                          } else {
                            _month++;
                          }
                        });
                        _load();
                      },
                    ),
                  ],
                ),
              ),
            ),

            const SizedBox(height: 16),

            // Tổng lương
            Card(
              color: Colors.indigo,
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(16),
              ),
              child: Padding(
                padding: const EdgeInsets.all(20),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text(
                      "Lương gộp (GROSS)",
                      style: TextStyle(color: Colors.white70),
                    ),
                    const SizedBox(height: 6),
                    Text(
                      money(grossSalary),
                      style: const TextStyle(
                        color: Colors.white,
                        fontSize: 32,
                        fontWeight: FontWeight.bold,
                      ),
                    ),

                    const SizedBox(height: 20),

                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceAround,
                      children: [
                        _miniBox("Giờ làm", "${totalHours.toInt()}h"),
                        _miniBox("Đi trễ", "$lateDays lần"),
                        _miniBox("OT", "$otDays ngày"),
                      ],
                    ),
                  ],
                ),
              ),
            ),

            const SizedBox(height: 20),

            const Text(
              "Chi tiết lương",
              style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold),
            ),

            const SizedBox(height: 10),

            _tile(Icons.payments, "Lương cơ bản", money(baseSalary)),
            _tile(
              Icons.workspace_premium,
              "Thưởng thâm niên",
              money(seniorityBonus),
              subtitle: "Theo số năm công tác",
            ),
            _tile(Icons.trending_up, "Ngày làm thêm (OT)", "$otDays ngày"),
            _tile(Icons.warning_amber_rounded, "Đi trễ", "$lateDays lần"),

            const SizedBox(height: 20),
            
            // Các khoản trừ
            const Text(
              "Các khoản trừ",
              style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold),
            ),
            const SizedBox(height: 10),
            
            if (totalInsurance > 0) ...[
              ExpansionTile(
                leading: const Icon(Icons.shield, color: Colors.blue),
                title: const Text(
                  "Bảo hiểm",
                  style: TextStyle(fontSize: 16, fontWeight: FontWeight.w600),
                ),
                subtitle: Text(money(totalInsurance)),
                children: [
                  if (socialInsurance > 0)
                    _tile(Icons.shield, "BHXH (8%)", money(socialInsurance)),
                  if (healthInsurance > 0)
                    _tile(Icons.medical_services, "BHYT (1.5%)", money(healthInsurance)),
                  if (unemploymentInsurance > 0)
                    _tile(Icons.work_off, "BHTN (1%)", money(unemploymentInsurance)),
                ],
              ),
            ] else
              _tile(Icons.shield, "Bảo hiểm", money(0)),
            
            if (personalIncomeTax > 0)
              _tile(Icons.receipt_long, "Thuế TNCN", money(personalIncomeTax), 
                subtitle: "Thuế thu nhập cá nhân"),
            
            const SizedBox(height: 20),

            // Trạng thái đã nhận lương
            Card(
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(12),
              ),
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    const Row(
                      children: [
                        Icon(Icons.payment, color: Colors.indigo),
                        SizedBox(width: 8),
                        Text(
                          "Trạng thái",
                          style: TextStyle(
                            fontSize: 16,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                      ],
                    ),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                      decoration: BoxDecoration(
                        color: paymentStatus == 'PAID' 
                            ? Colors.green.shade100 
                            : paymentStatus == 'CANCELLED'
                                ? Colors.red.shade100
                                : Colors.orange.shade100,
                        borderRadius: BorderRadius.circular(20),
                      ),
                      child: Text(
                        paymentStatus == 'PAID' 
                            ? '✅ Đã nhận lương'
                            : paymentStatus == 'CANCELLED'
                                ? '❌ Đã hủy'
                                : '⏳ Chờ phát lương',
                        style: TextStyle(
                          fontSize: 14,
                          fontWeight: FontWeight.bold,
                          color: paymentStatus == 'PAID' 
                              ? Colors.green.shade700 
                              : paymentStatus == 'CANCELLED'
                                  ? Colors.red.shade700
                                  : Colors.orange.shade700,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ),

            const SizedBox(height: 20),

            // Thực lãnh (NET)
            Card(
              color: Colors.green.shade50,
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(12),
                side: BorderSide(color: Colors.green.shade200, width: 2),
              ),
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Flexible(
                          child: Row(
                            children: [
                              const Icon(Icons.account_balance_wallet, color: Colors.green),
                              const SizedBox(width: 8),
                              const Flexible(
                                child: Text(
                                  "Lương thực nhận (NET)",
                                  style: TextStyle(
                                    fontSize: 18,
                                    fontWeight: FontWeight.bold,
                                  ),
                                  overflow: TextOverflow.ellipsis,
                                ),
                              ),
                            ],
                          ),
                        ),
                        Flexible(
                          child: Text(
                            money(netSalary),
                            style: TextStyle(
                              fontSize: 24,
                              fontWeight: FontWeight.bold,
                              color: Colors.green.shade700,
                            ),
                            textAlign: TextAlign.end,
                            overflow: TextOverflow.ellipsis,
                          ),
                        ),
                      ],
                    ),
                    if (grossSalary != netSalary) ...[
                      const SizedBox(height: 8),
                      const Divider(),
                      const SizedBox(height: 8),
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          const Flexible(
                            child: Text(
                              "Lương gộp (GROSS)",
                              style: TextStyle(fontSize: 14, color: Colors.grey),
                              overflow: TextOverflow.ellipsis,
                            ),
                          ),
                          Flexible(
                            child: Text(
                              money(grossSalary),
                              style: const TextStyle(fontSize: 14, color: Colors.grey),
                              textAlign: TextAlign.end,
                              overflow: TextOverflow.ellipsis,
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 4),
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          const Flexible(
                            child: Text(
                              "Trừ bảo hiểm",
                              style: TextStyle(fontSize: 14, color: Colors.grey),
                              overflow: TextOverflow.ellipsis,
                            ),
                          ),
                          Flexible(
                            child: Text(
                              "-${money(totalInsurance)}",
                              style: const TextStyle(fontSize: 14, color: Colors.red),
                              textAlign: TextAlign.end,
                              overflow: TextOverflow.ellipsis,
                            ),
                          ),
                        ],
                      ),
                      if (personalIncomeTax > 0) ...[
                        const SizedBox(height: 4),
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            const Flexible(
                              child: Text(
                                "Trừ thuế TNCN",
                                style: TextStyle(fontSize: 14, color: Colors.grey),
                                overflow: TextOverflow.ellipsis,
                              ),
                            ),
                            Flexible(
                              child: Text(
                                "-${money(personalIncomeTax)}",
                                style: const TextStyle(fontSize: 14, color: Colors.red),
                                textAlign: TextAlign.end,
                                overflow: TextOverflow.ellipsis,
                              ),
                            ),
                          ],
                        ),
                      ],
                    ],
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _tile(IconData icon, String title, String value, {String? subtitle}) {
    return Card(
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
      child: ListTile(
        leading: Icon(icon, color: Colors.indigo),
        title: Text(
          title,
          style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w600),
        ),
        subtitle: subtitle != null ? Text(subtitle) : null,
        trailing: Text(
          value,
          style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
        ),
      ),
    );
  }

  Widget _miniBox(String label, String value) {
    return Column(
      children: [
        Text(label, style: const TextStyle(color: Colors.white70)),
        const SizedBox(height: 4),
        Text(
          value,
          style: const TextStyle(
            color: Colors.white,
            fontWeight: FontWeight.bold,
          ),
        ),
      ],
    );
  }
}
