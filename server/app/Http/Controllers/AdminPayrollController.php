<?php

namespace App\Http\Controllers;

use App\Models\Order;
use App\Models\User;
use App\Models\AdminSidebarItem;
use App\Models\EmployeePosition;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class AdminPayrollController extends Controller
{
    private const EARNING_ADJUSTMENTS = ['bonus', 'allowance', 'overtime'];

    private const DEDUCTION_ADJUSTMENTS = [
        'deduction',
        'absent_deduction',
        'unpaid_leave',
        'salary_advance',
        'loan_installment',
        'tax_deduction',
        'other_deduction',
    ];

    public function dashboard()
    {
        $period = now()->startOfMonth()->toDateString();
        return response()->json([
            'employee_count' => DB::table('employee_salaries')->where('is_active', true)->distinct('employee_id')->count('employee_id'),
            'pending_adjustments' => DB::table('payroll_adjustments')->where('status', 'pending')->count(),
            'current_run' => DB::table('payroll_runs')->where('period', $period)->first(),
            'latest_runs' => DB::table('payroll_runs')->orderByDesc('period')->limit(6)->get()->map(fn ($run) => $this->runData($run->id)),
            'monthly_total' => DB::table('payroll_items')->join('payroll_runs', 'payroll_runs.id', '=', 'payroll_items.payroll_run_id')->where('payroll_runs.period', $period)->sum('net_pay'),
        ]);
    }

    public function structures()
    {
        $positions = EmployeePosition::query()->pluck('title', 'id');
        $layers = AdminSidebarItem::query()->get()->mapWithKeys(fn ($item) => [(string) $item->id => $item->name]);
        $structures = DB::table('salary_structures')->orderByDesc('id')->get()->map(function ($structure) use ($positions, $layers) {
            $structure->position_title = $positions[(int) ($structure->employee_position_id ?? 0)] ?? null;
            $layerIds = $structure->office_layer_ids
                ? (is_array($structure->office_layer_ids) ? $structure->office_layer_ids : json_decode($structure->office_layer_ids, true))
                : [];
            $layerIds = is_array($layerIds) ? $layerIds : [];
            if ($layerIds === [] && $structure->office_layer_id) {
                $layerIds = [(string) $structure->office_layer_id];
            }
            $structure->office_layer_ids = array_values(array_map('strval', $layerIds));
            $structure->office_layer_names = collect($structure->office_layer_ids)
                ->map(fn ($layerId) => $layers[$layerId] ?? null)
                ->filter()
                ->values();
            $structure->office_layer_name = $structure->office_layer_names->implode(', ');
            return $structure;
        });

        return response()->json(['data' => $structures]);
    }

    public function saveStructure(Request $request, ?int $id = null)
    {
        $layerIds = $request->input('office_layer_ids');
        if (! is_array($layerIds) && $request->filled('office_layer_id')) {
            $layerIds = [$request->input('office_layer_id')];
        }
        if (is_array($layerIds)) {
            $request->merge(['office_layer_ids' => array_values(array_unique($layerIds))]);
        }

        $positionId = $request->input('employee_position_id');
        if (is_int($positionId)) {
            $request->merge(['employee_position_id' => (string) $positionId]);
        } elseif (is_string($positionId)) {
            $positionId = trim($positionId);
            if (preg_match('~^[\s/\^$i0-9]+$~iD', $positionId) === 1
                && preg_match('~([0-9]+)~', $positionId, $matches) === 1) {
                $request->merge(['employee_position_id' => $matches[1]]);
            }
        }

        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'office_layer_ids' => ['required', 'array', 'min:1'],
            'office_layer_ids.*' => ['required', 'string', 'distinct', 'exists:admin_sidebar_items,_id'],
            'employee_position_id' => ['bail', 'required', 'string', 'regex:/^\d+$/'],
            'base_salary' => ['required', 'numeric', 'min:0'],
            'effective_from' => ['required', 'date'],
            'is_active' => ['sometimes', 'boolean'],
        ]);
        $positionId = (int) $data['employee_position_id'];
        if (! EmployeePosition::query()->whereKey($positionId)->exists()) {
            throw ValidationException::withMessages([
                'employee_position_id' => ['The selected designation is invalid.'],
            ]);
        }
        $data['employee_position_id'] = $positionId;
        $data['office_layer_ids'] = json_encode($data['office_layer_ids'], JSON_THROW_ON_ERROR);
        $data['office_layer_id'] = json_decode($data['office_layer_ids'], true)[0] ?? null;
        $data['is_active'] = $data['is_active'] ?? true;
        if ($id) DB::table('salary_structures')->where('id', $id)->update([...$data, 'updated_at' => now()]);
        else $id = DB::table('salary_structures')->insertGetId([...$data, 'created_at' => now(), 'updated_at' => now()]);
        return response()->json(['data' => DB::table('salary_structures')->find($id)]);
    }

    public function employees()
    {
        return response()->json(['employees' => User::query()->where('role','employee')->orderBy('name')->get(['id','name','email','employee_type','job_title','staff_status']), 'structures' => DB::table('salary_structures')->where('is_active',true)->orderBy('name')->get(['id','name']), 'assignments' => DB::table('employee_salaries')->join('users','users.id','=','employee_salaries.employee_id')->join('salary_structures','salary_structures.id','=','employee_salaries.salary_structure_id')->select('employee_salaries.*','users.name as employee_name','users.email','users.employee_type','users.job_title','salary_structures.name as structure_name', DB::raw('COALESCE(employee_salaries.base_salary, salary_structures.base_salary) as current_salary'))->orderBy('users.name')->get()]);
    }

    public function assignEmployee(Request $request)
    {
        $data = $request->validate([
            'employee_id' => ['required', 'integer'],
            'salary_structure_id' => ['required', 'integer'],
            'base_salary' => ['nullable', 'numeric', 'min:0'],
            'effective_from' => ['required', 'date'],
            'is_active' => ['sometimes', 'boolean'],
        ]);
        if (! User::query()->whereKey($data['employee_id'])->where('role', 'employee')->exists()) {
            throw ValidationException::withMessages([
                'employee_id' => ['The selected employee is invalid.'],
            ]);
        }
        if (! DB::table('salary_structures')->where('id', $data['salary_structure_id'])->exists()) {
            throw ValidationException::withMessages([
                'salary_structure_id' => ['The selected salary structure is invalid.'],
            ]);
        }

        DB::transaction(function () use ($data) {
            DB::table('employee_salaries')->where('employee_id',$data['employee_id'])->update(['is_active'=>false,'updated_at'=>now()]);
            $row = DB::table('employee_salaries')->where('employee_id',$data['employee_id'])->where('salary_structure_id',$data['salary_structure_id'])->first();
            if ($row) DB::table('employee_salaries')->where('id',$row->id)->update([...$data,'is_active'=>$data['is_active']??true,'updated_at'=>now()]);
            else DB::table('employee_salaries')->insert([...$data,'is_active'=>$data['is_active']??true,'created_at'=>now(),'updated_at'=>now()]);
        });
        return $this->employees();
    }

    public function promoteEmployee(Request $request)
    {
        $data = $request->validate([
            'employee_id' => ['required', 'integer'],
            'increase_percent' => ['required', 'numeric', 'gt:0', 'max:100'],
            'effective_from' => ['required', 'date'],
        ]);
        if (! User::query()->whereKey($data['employee_id'])->where('role', 'employee')->exists()) {
            throw ValidationException::withMessages([
                'employee_id' => ['The selected employee is invalid.'],
            ]);
        }

        $promotion = DB::transaction(function () use ($data) {
            $assignment = DB::table('employee_salaries')
                ->join('salary_structures', 'salary_structures.id', '=', 'employee_salaries.salary_structure_id')
                ->where('employee_salaries.employee_id', $data['employee_id'])
                ->where('employee_salaries.is_active', true)
                ->select(
                    'employee_salaries.id',
                    'employee_salaries.base_salary',
                    'salary_structures.base_salary as structure_base_salary'
                )
                ->lockForUpdate()
                ->first();

            if (! $assignment) {
                throw ValidationException::withMessages([
                    'employee_id' => ['Assign an active salary structure to this employee before applying a promotion.'],
                ]);
            }

            $currentSalary = (float) ($assignment->base_salary ?? $assignment->structure_base_salary);
            $newSalary = round($currentSalary * (1 + ((float) $data['increase_percent'] / 100)), 2);

            DB::table('employee_salaries')
                ->where('id', $assignment->id)
                ->update([
                    'base_salary' => $newSalary,
                    'effective_from' => $data['effective_from'],
                    'updated_at' => now(),
                ]);

            return [
                'employee_id' => (int) $data['employee_id'],
                'previous_salary' => $currentSalary,
                'increase_percent' => (float) $data['increase_percent'],
                'new_salary' => $newSalary,
                'effective_from' => $data['effective_from'],
            ];
        });

        return response()->json(['data' => $promotion]);
    }

    public function rules()
    {
        return response()->json(['data' => DB::table('commission_rules')->orderByDesc('id')->get()]);
    }

    public function saveRule(Request $request, ?int $id = null)
    {
        $data = $request->validate(['name'=>['required','string','max:120'],'employee_type'=>['nullable',Rule::in(['products','orders','both'])],'rate_percent'=>['required','numeric','min:0','max:100'],'is_active'=>['sometimes','boolean']]);
        $data['is_active']=$data['is_active']??true;
        if($id) DB::table('commission_rules')->where('id',$id)->update([...$data,'updated_at'=>now()]);
        else $id=DB::table('commission_rules')->insertGetId([...$data,'created_at'=>now(),'updated_at'=>now()]);
        return response()->json(['data'=>DB::table('commission_rules')->find($id)]);
    }

    public function adjustments(Request $request)
    {
        $type = $request->query('type');
        $query = DB::table('payroll_adjustments')->join('users','users.id','=','payroll_adjustments.employee_id')->select('payroll_adjustments.*','users.name as employee_name')->orderByDesc('period')->orderByDesc('id');
        if ($type === 'deduction') $query->whereIn('type', self::DEDUCTION_ADJUSTMENTS);
        elseif ($type === 'earning') $query->whereIn('type', self::EARNING_ADJUSTMENTS);
        elseif (in_array($type, [...self::EARNING_ADJUSTMENTS, ...self::DEDUCTION_ADJUSTMENTS], true)) $query->where('type',$type);
        return response()->json(['data'=>$query->limit(300)->get(), 'employees'=>User::where('role','employee')->orderBy('name')->get(['id','name'])]);
    }

    public function saveAdjustment(Request $request)
    {
        $data=$request->validate(['employee_id'=>['required','integer'],'type'=>['required',Rule::in([...self::EARNING_ADJUSTMENTS, ...self::DEDUCTION_ADJUSTMENTS])],'label'=>['required','string','max:120'],'amount'=>['required','numeric','gt:0'],'period'=>['required','date'],'note'=>['nullable','string','max:1000']]);
        if (! User::query()->whereKey($data['employee_id'])->where('role', 'employee')->exists()) {
            throw ValidationException::withMessages([
                'employee_id' => ['The selected employee is invalid.'],
            ]);
        }

        $id=DB::table('payroll_adjustments')->insertGetId([...$data,'period'=>date('Y-m-01',strtotime($data['period'])),'created_at'=>now(),'updated_at'=>now()]);
        return response()->json(['data'=>DB::table('payroll_adjustments')->find($id)],201);
    }

    public function process(Request $request)
    {
        $period = $request->validate(['period'=>['required','date']])['period']; $period=date('Y-m-01',strtotime($period));
        $run=DB::transaction(function() use($period,$request) {
            $existing=DB::table('payroll_runs')->where('period',$period)->first();
            if($existing) abort(422, $existing->status === 'paid' ? 'This payroll period has already been paid.' : 'Payroll has already been processed for this period. Use the existing run from Payment History.');
            $runId=DB::table('payroll_runs')->insertGetId(['period'=>$period,'status'=>'processed','processed_by'=>$request->user()->id,'created_at'=>now(),'updated_at'=>now()]);
            $from=$period; $to=date('Y-m-t',strtotime($period));
            $employees=DB::table('employee_salaries')->join('users','users.id','=','employee_salaries.employee_id')->join('salary_structures','salary_structures.id','=','employee_salaries.salary_structure_id')->where('employee_salaries.is_active',true)->where('users.role','employee')->where('users.staff_status','active')->whereDate('employee_salaries.effective_from','<=',$to)->select('users.id','users.employee_type',DB::raw('COALESCE(employee_salaries.base_salary,salary_structures.base_salary) as base_salary'))->get()->unique('id');
            if ($employees->isEmpty()) {
                throw ValidationException::withMessages([
                    'period' => ['No active employees with an effective salary assignment were found for this payroll period.'],
                ]);
            }

            foreach($employees as $employee) {
                $rate=(float)DB::table('commission_rules')->where('is_active',true)->where(fn($q)=>$q->whereNull('employee_type')->orWhere('employee_type',$employee->employee_type)->orWhere('employee_type','both'))->orderByDesc('rate_percent')->value('rate_percent');
                $sales=(float)Order::where('assigned_employee_id',$employee->id)->whereIn('status',['completed','delivered'])->whereBetween(DB::raw('COALESCE(completed_at, created_at)'),[$from,$to.' 23:59:59'])->sum('total');
                $commission=round($sales*$rate/100,2); $adj=DB::table('payroll_adjustments')->where('employee_id',$employee->id)->where('period',$period)->where('status','pending')->get()->groupBy('type');
                $sumAdjustment = fn (string $type): float => (float) ($adj->get($type)?->sum('amount') ?? 0);
                $bonus=$sumAdjustment('bonus');
                $allowance=$sumAdjustment('allowance');
                $overtime=$sumAdjustment('overtime');
                $absentDeduction=$sumAdjustment('absent_deduction');
                $unpaidLeaveDeduction=$sumAdjustment('unpaid_leave');
                $salaryAdvance=$sumAdjustment('salary_advance');
                $loanInstallment=$sumAdjustment('loan_installment');
                $taxDeduction=$sumAdjustment('tax_deduction');
                $otherDeduction=$sumAdjustment('deduction') + $sumAdjustment('other_deduction');
                $totalEarnings=(float)$employee->base_salary+$commission+$bonus+$allowance+$overtime;
                $deductions=$absentDeduction+$unpaidLeaveDeduction+$salaryAdvance+$loanInstallment+$taxDeduction+$otherDeduction;
                $base=(float)$employee->base_salary;
                DB::table('payroll_items')->insert([
                    'payroll_run_id'=>$runId,
                    'employee_id'=>$employee->id,
                    'base_salary'=>$base,
                    'commission'=>$commission,
                    'bonus'=>$bonus,
                    'allowance'=>$allowance,
                    'overtime'=>$overtime,
                    'absent_deduction'=>$absentDeduction,
                    'unpaid_leave_deduction'=>$unpaidLeaveDeduction,
                    'salary_advance'=>$salaryAdvance,
                    'loan_installment'=>$loanInstallment,
                    'tax_deduction'=>$taxDeduction,
                    'other_deduction'=>$otherDeduction,
                    'total_earnings'=>$totalEarnings,
                    'deductions'=>$deductions,
                    'net_pay'=>max(0,$totalEarnings-$deductions),
                    'created_at'=>now(),
                    'updated_at'=>now(),
                ]);
            }
            DB::table('payroll_adjustments')->where('period',$period)->where('status','pending')->update(['status'=>'applied','updated_at'=>now()]);
            DB::table('payroll_runs')->where('id',$runId)->update(['status'=>'processed','processed_by'=>$request->user()->id,'updated_at'=>now()]);
            return $runId;
        });
        return response()->json(['data'=>$this->runData($run)]);
    }

    private function runData($id)
    {
        $run=DB::table('payroll_runs')
            ->leftJoin('users as processor', 'processor.id', '=', 'payroll_runs.processed_by')
            ->leftJoin('users as verifier', 'verifier.id', '=', 'payroll_runs.verified_by')
            ->leftJoin('users as approver', 'approver.id', '=', 'payroll_runs.approved_by')
            ->where('payroll_runs.id', $id)
            ->select(
                'payroll_runs.*',
                'processor.name as processed_by_name',
                'verifier.name as verified_by_name',
                'approver.name as approved_by_name',
            )
            ->first();
        if(!$run) return null;
        $run->items=DB::table('payroll_items')->join('users','users.id','=','payroll_items.employee_id')->where('payroll_run_id',$id)->select('payroll_items.*','users.name as employee_name','users.email')->orderBy('users.name')->get();
        $run->total=$run->items->sum('net_pay');
        $run->total_earnings=$run->items->sum('total_earnings');
        $run->total_deductions=$run->items->sum('deductions');
        return $run;
    }

    public function runs(Request $request)
    {
        $runs=DB::table('payroll_runs')->orderByDesc('period')->get()->map(fn($run)=>$this->runData($run->id));
        return response()->json(['data'=>$runs]);
    }

    public function verify(int $run, Request $request)
    {
        DB::transaction(function () use ($run, $request) {
            $payrollRun = DB::table('payroll_runs')->where('id', $run)->lockForUpdate()->first();
            abort_unless($payrollRun, 404);
            abort_unless($payrollRun->status === 'processed', 422, 'Only processed payroll can be verified.');
            DB::table('payroll_runs')->where('id', $run)->update([
                'status' => 'verified',
                'verified_by' => $request->user()->id,
                'verified_at' => now(),
                'updated_at' => now(),
            ]);
        });

        return response()->json(['data'=>$this->runData($run)]);
    }

    public function approve(int $run, Request $request)
    {
        DB::transaction(function () use ($run, $request) {
            $payrollRun = DB::table('payroll_runs')->where('id', $run)->lockForUpdate()->first();
            abort_unless($payrollRun, 404);
            abort_unless($payrollRun->status === 'verified', 422, 'Payroll must be HR-verified before admin approval.');
            DB::table('payroll_runs')->where('id', $run)->update([
                'status' => 'approved',
                'approved_by' => $request->user()->id,
                'approved_at' => now(),
                'updated_at' => now(),
            ]);
        });

        return response()->json(['data'=>$this->runData($run)]);
    }

    public function markPaid(int $run)
    {
        DB::transaction(function () use ($run) {
            $payrollRun = DB::table('payroll_runs')->where('id', $run)->lockForUpdate()->first();
            abort_unless($payrollRun, 404);
            abort_unless($payrollRun->status === 'approved', 422, 'Admin approval is required before payroll can be marked paid.');
            DB::table('payroll_items')->where('payroll_run_id',$run)->where('payment_status','unpaid')->update(['payment_status'=>'paid','paid_at'=>now(),'updated_at'=>now()]);
            DB::table('payroll_runs')->where('id',$run)->update(['status'=>'paid','updated_at'=>now()]);
        });

        return response()->json(['data'=>$this->runData($run)]);
    }

    public function destroyStructure(int $id)
    {
        DB::table('salary_structures')->where('id',$id)->delete(); return response()->json(['success'=>true]);
    }

    public function destroyRule(int $id)
    {
        DB::table('commission_rules')->where('id',$id)->delete(); return response()->json(['success'=>true]);
    }
}
