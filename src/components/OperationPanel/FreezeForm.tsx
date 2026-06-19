import { useState } from 'react';
import { Snowflake, Package, AlertTriangle, CheckCircle2, XCircle, User, FileText, Tag, AlertCircle } from 'lucide-react';
import { useInventoryStore } from '@/store/useInventoryStore';
import { StatusBadge } from '@/components/common/StatusBadge';
import { formatDate } from '@/utils/inventoryCalculator';
import type { Batch } from '@/types';

const freezeReasons = [
  { value: 'quality_issue', label: '质量问题' },
  { value: 'damaged_packaging', label: '包装破损' },
  { value: 'near_expiry', label: '临期处理' },
  { value: 'customer_return', label: '客户退货' },
  { value: 'inspection_failed', label: '抽检不合格' },
  { value: 'other', label: '其他原因' }
];

export function FreezeForm() {
  const { skus, batches, toggleFreeze } = useInventoryStore();
  const [selectedSku, setSelectedSku] = useState('');
  const [freezeFormData, setFreezeFormData] = useState<Record<string, {
    reason: string;
    remark: string;
    person: string;
  }>>({});
  const [validationErrors, setValidationErrors] = useState<Record<string, string[]>>({});

  const skuBatches = selectedSku
    ? batches.filter(b => b.skuId === selectedSku).sort(
        (a, b) => new Date(a.productionDate).getTime() - new Date(b.productionDate).getTime()
      )
    : [];

  const getFormData = (batchId: string) => {
    return freezeFormData[batchId] || { reason: '', remark: '', person: '' };
  };

  const updateFormData = (batchId: string, field: string, value: string) => {
    setFreezeFormData(prev => ({
      ...prev,
      [batchId]: {
        ...getFormData(batchId),
        [field]: value
      }
    }));
    if (validationErrors[batchId]) {
      setValidationErrors(prev => {
        const next = { ...prev };
        delete next[batchId];
        return next;
      });
    }
  };

  const validateFreezeForm = (batchId: string): string[] => {
    const formData = getFormData(batchId);
    const errors: string[] = [];
    if (!formData.reason.trim()) errors.push('冻结原因为必填');
    if (!formData.person.trim()) errors.push('冻结人为必填');
    if (!formData.remark.trim()) errors.push('备注为必填');
    return errors;
  };

  const handleToggleFreeze = (batchId: string) => {
    const batch = batches.find(b => b.id === batchId);
    if (!batch) return;

    if (!batch.isFrozen) {
      const errors = validateFreezeForm(batchId);
      if (errors.length > 0) {
        setValidationErrors(prev => ({ ...prev, [batchId]: errors }));
        return;
      }
    }

    const formData = getFormData(batchId);
    const reasonLabel = freezeReasons.find(r => r.value === formData.reason)?.label;
    toggleFreeze(
      batchId,
      reasonLabel || formData.reason,
      formData.remark,
      formData.person
    );

    if (!batch.isFrozen && validationErrors[batchId]) {
      setValidationErrors(prev => {
        const next = { ...prev };
        delete next[batchId];
        return next;
      });
    }
  };

  return (
    <div className="space-y-4">
      <div className="text-center mb-6">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-slate-700/50 border border-slate-600 mb-3">
          <Snowflake size={32} className="text-cyan-400" />
        </div>
        <h3 className="text-lg font-semibold text-slate-100">残次品冻结</h3>
        <p className="text-sm text-slate-400">一键冻结有问题的批次，不可参与出库</p>
      </div>

      <div>
        <label className="flex items-center gap-2 text-sm font-medium text-slate-300 mb-2">
          <Package size={14} />
          选择商品
        </label>
        <select
          value={selectedSku}
          onChange={(e) => setSelectedSku(e.target.value)}
          className="w-full px-4 py-3 bg-slate-800 border border-slate-600 rounded-lg text-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500 transition-all"
        >
          <option value="">请选择商品...</option>
          {skus.map((sku) => (
            <option key={sku.id} value={sku.id}>
              {sku.name} ({sku.skuCode})
            </option>
          ))}
        </select>
      </div>

      {selectedSku && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-medium text-slate-300">批次列表</h4>
            <div className="flex items-center gap-4 text-xs">
              <div className="flex items-center gap-1">
                <CheckCircle2 size={12} className="text-emerald-400" />
                <span className="text-slate-400">可出库</span>
              </div>
              <div className="flex items-center gap-1">
                <Snowflake size={12} className="text-cyan-400" />
                <span className="text-slate-400">已冻结</span>
              </div>
              <div className="flex items-center gap-1">
                <XCircle size={12} className="text-red-400" />
                <span className="text-slate-400">已过期</span>
              </div>
            </div>
          </div>

          {skuBatches.length === 0 ? (
            <div className="text-center py-8 text-slate-500">
              <Package size={32} className="mx-auto mb-2 opacity-50" />
              <p className="text-sm">暂无批次</p>
            </div>
          ) : (
            <div className="space-y-2 max-h-80 overflow-y-auto pr-2 custom-scrollbar">
              {skuBatches.map((batch: Batch, index: number) => (
                <div
                  key={batch.id}
                  className={`p-3 rounded-lg border transition-all duration-200 ${
                    batch.isFrozen
                      ? 'bg-cyan-900/10 border-cyan-800/50'
                      : batch.status === 'expired'
                        ? 'bg-red-900/10 border-red-800/50'
                        : 'bg-slate-800/50 border-slate-700 hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="w-6 h-6 flex items-center justify-center text-xs font-bold rounded bg-slate-700 text-slate-300">
                          {index + 1}
                        </span>
                        <span className="font-mono text-sm text-slate-200">{batch.batchNo}</span>
                        <StatusBadge
                          status={batch.status}
                          isFrozen={batch.isFrozen}
                          showText={false}
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-xs text-slate-400">
                        <div>
                          <span className="text-slate-500">生产:</span>{' '}
                          {formatDate(batch.productionDate)}
                        </div>
                        <div>
                          <span className="text-slate-500">过期:</span>{' '}
                          {formatDate(batch.expiryDate)}
                        </div>
                      </div>
                      <div className="mt-2 flex items-center gap-2">
                        <span className="text-xs text-slate-500">库存:</span>
                        <span className={`font-mono font-bold ${
                          batch.isFrozen ? 'text-cyan-400' : batch.status === 'expired' ? 'text-red-400' : 'text-emerald-400'
                        }`}>
                          {batch.availableQuantity} 件
                        </span>
                      </div>

                      {!batch.isFrozen && !batch.freezeReason && batch.status !== 'expired' && (
                        <div className="mt-3 pt-3 border-t border-slate-700/50 space-y-2">
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label className="flex items-center gap-1 text-xs text-slate-500 mb-1">
                                <Tag size={10} />
                                冻结原因
                                <span className="text-red-400">*</span>
                              </label>
                              <select
                                value={getFormData(batch.id).reason}
                                onChange={(e) => updateFormData(batch.id, 'reason', e.target.value)}
                                className={`w-full px-2 py-1.5 text-xs bg-slate-800 border rounded text-slate-200 focus:outline-none focus:ring-1 focus:ring-cyan-500/50 ${
                                  validationErrors[batch.id]?.includes('冻结原因为必填')
                                    ? 'border-red-500/60 focus:ring-red-500/50'
                                    : 'border-slate-600'
                                }`}
                              >
                                <option value="">请选择原因</option>
                                {freezeReasons.map(reason => (
                                  <option key={reason.value} value={reason.value}>
                                    {reason.label}
                                  </option>
                                ))}
                              </select>
                            </div>
                            <div>
                              <label className="flex items-center gap-1 text-xs text-slate-500 mb-1">
                                <User size={10} />
                                冻结人
                                <span className="text-red-400">*</span>
                              </label>
                              <input
                                type="text"
                                value={getFormData(batch.id).person}
                                onChange={(e) => updateFormData(batch.id, 'person', e.target.value)}
                                placeholder="输入操作人"
                                className={`w-full px-2 py-1.5 text-xs bg-slate-800 border rounded text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-cyan-500/50 ${
                                  validationErrors[batch.id]?.includes('冻结人为必填')
                                    ? 'border-red-500/60 focus:ring-red-500/50'
                                    : 'border-slate-600'
                                }`}
                              />
                            </div>
                          </div>
                          <div>
                            <label className="flex items-center gap-1 text-xs text-slate-500 mb-1">
                              <FileText size={10} />
                              备注
                              <span className="text-red-400">*</span>
                            </label>
                            <input
                              type="text"
                              value={getFormData(batch.id).remark}
                              onChange={(e) => updateFormData(batch.id, 'remark', e.target.value)}
                              placeholder="输入备注信息"
                              className={`w-full px-2 py-1.5 text-xs bg-slate-800 border rounded text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-cyan-500/50 ${
                                validationErrors[batch.id]?.includes('备注为必填')
                                  ? 'border-red-500/60 focus:ring-red-500/50'
                                  : 'border-slate-600'
                              }`}
                            />
                          </div>
                          {validationErrors[batch.id] && validationErrors[batch.id].length > 0 && (
                            <div className="flex items-start gap-1.5 p-2 rounded bg-red-900/20 border border-red-800/40">
                              <AlertCircle size={12} className="text-red-400 mt-0.5 flex-shrink-0" />
                              <div className="text-xs text-red-400 space-y-0.5">
                                {validationErrors[batch.id].map((err, i) => (
                                  <div key={i}>{err}</div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                      {(batch.freezeReason || batch.freezeRemark || batch.freezePerson) && (
                        <div className={`mt-3 pt-3 border-t space-y-1 text-xs ${
                          batch.isFrozen ? 'border-cyan-800/30' : 'border-slate-700/50'
                        }`}>
                          <div className="flex items-center gap-1.5 mb-1">
                            {batch.isFrozen ? (
                              <Snowflake size={10} className="text-cyan-500" />
                            ) : (
                              <CheckCircle2 size={10} className="text-emerald-500" />
                            )}
                            <span className={`text-xs font-medium ${
                              batch.isFrozen ? 'text-cyan-400' : 'text-slate-500'
                            }`}>
                              {batch.isFrozen ? '当前冻结信息' : '冻结历史留痕'}
                            </span>
                          </div>
                          {batch.freezeReason && (
                            <div className="flex items-start gap-2">
                              <Tag size={10} className={batch.isFrozen ? 'text-cyan-500 mt-0.5 flex-shrink-0' : 'text-slate-500 mt-0.5 flex-shrink-0'} />
                              <span className="text-slate-500">原因: <span className={batch.isFrozen ? 'text-cyan-400' : 'text-slate-400'}>{batch.freezeReason}</span></span>
                            </div>
                          )}
                          {batch.freezePerson && (
                            <div className="flex items-start gap-2">
                              <User size={10} className={batch.isFrozen ? 'text-cyan-500 mt-0.5 flex-shrink-0' : 'text-slate-500 mt-0.5 flex-shrink-0'} />
                              <span className="text-slate-500">操作人: <span className={batch.isFrozen ? 'text-cyan-400' : 'text-slate-400'}>{batch.freezePerson}</span></span>
                            </div>
                          )}
                          {batch.freezeRemark && (
                            <div className="flex items-start gap-2">
                              <FileText size={10} className={batch.isFrozen ? 'text-cyan-500 mt-0.5 flex-shrink-0' : 'text-slate-500 mt-0.5 flex-shrink-0'} />
                              <span className="text-slate-500">备注: <span className={batch.isFrozen ? 'text-cyan-400' : 'text-slate-400'}>{batch.freezeRemark}</span></span>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                    <button
                      onClick={() => handleToggleFreeze(batch.id)}
                      disabled={batch.status === 'expired'}
                      className={`px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200 flex items-center gap-1.5 self-start ${
                        batch.status === 'expired'
                          ? 'bg-slate-800 text-slate-600 cursor-not-allowed'
                          : batch.isFrozen
                            ? 'bg-amber-500/20 text-amber-400 hover:bg-amber-500/30 border border-amber-500/30'
                            : 'bg-cyan-500/20 text-cyan-400 hover:bg-cyan-500/30 border border-cyan-500/30'
                      }`}
                    >
                      <Snowflake size={14} />
                      {batch.isFrozen ? '解冻' : '冻结'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {selectedSku && (
        <div className="p-3 bg-amber-900/20 border border-amber-800/50 rounded-lg">
          <div className="flex items-start gap-2">
            <AlertTriangle size={16} className="text-amber-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-amber-300">操作提示</p>
              <p className="text-xs text-amber-400/70 mt-0.5">
                冻结后的批次将无法参与出库分配，直到解冻。已过期的批次无法解冻。
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
