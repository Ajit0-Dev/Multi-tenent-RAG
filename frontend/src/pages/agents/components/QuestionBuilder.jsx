import React, { useState } from 'react';
import Icon from 'components/AppIcon';

const QuestionBuilder = ({ questions = [], onChange }) => {
    const addQuestion = () => {
        onChange([...questions, {
            question_text: '',
            question_type: 'open',
            options_json: null,
            is_mandatory: false,
            sort_order: questions.length,
            parent_answer: null
        }]);
    };

    const updateQuestion = (index, field, value) => {
        const updated = [...questions];
        updated[index] = { ...updated[index], [field]: value };
        onChange(updated);
    };

    const removeQuestion = (index) => {
        const updated = questions.filter((_, i) => i !== index).map((q, i) => ({ ...q, sort_order: i }));
        onChange(updated);
    };

    const moveQuestion = (index, direction) => {
        const newIndex = index + direction;
        if (newIndex < 0 || newIndex >= questions.length) return;
        const updated = [...questions];
        [updated[index], updated[newIndex]] = [updated[newIndex], updated[index]];
        onChange(updated.map((q, i) => ({ ...q, sort_order: i })));
    };

    const getOptions = (optionsJson) => {
        try { return JSON.parse(optionsJson) || []; }
        catch { return []; }
    };

    const addOption = (qIndex) => {
        const opts = getOptions(questions[qIndex].options_json);
        opts.push('');
        updateQuestion(qIndex, 'options_json', JSON.stringify(opts));
    };

    const updateOption = (qIndex, optIndex, value) => {
        const opts = getOptions(questions[qIndex].options_json);
        opts[optIndex] = value;
        updateQuestion(qIndex, 'options_json', JSON.stringify(opts));
    };

    const removeOption = (qIndex, optIndex) => {
        const opts = getOptions(questions[qIndex].options_json).filter((_, i) => i !== optIndex);
        updateQuestion(qIndex, 'options_json', JSON.stringify(opts));
    };

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between mb-2">
                <h4 className="text-sm font-semibold text-[#0F172A]">Questions</h4>
                <button
                    type="button"
                    onClick={addQuestion}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#3B82F6] bg-[#EFF6FF] hover:bg-[#DBEAFE] rounded-lg transition-colors"
                >
                    <Icon name="Plus" size={14} />
                    Add Question
                </button>
            </div>

            {questions.length === 0 && (
                <div className="text-center py-8 border-2 border-dashed border-[#E2E8F0] rounded-xl">
                    <Icon name="HelpCircle" size={28} className="text-[#94A3B8] mx-auto mb-2" />
                    <p className="text-sm text-[#64748B]">No questions added yet</p>
                    <p className="text-xs text-[#94A3B8] mt-1">Add pre-defined questions for your agent to ask</p>
                </div>
            )}

            {questions.map((q, index) => {
                // Get all options from all questions that appear BEFORE this one
                const previousOptions = questions
                    .slice(0, index)
                    .flatMap(prevQ => {
                        const opts = getOptions(prevQ.options_json);
                        return opts.map(o => ({
                            qText: prevQ.question_text,
                            option: o
                        }));
                    })
                    .filter(o => o.option?.trim());

                return (
                    <div key={index} className="border border-[#E2E8F0] rounded-xl p-4 bg-[#FAFBFC] space-y-3">
                        <div className="flex items-start gap-3">
                            {/* Reorder */}
                            <div className="flex flex-col gap-0.5 pt-1">
                                <button type="button" onClick={() => moveQuestion(index, -1)} disabled={index === 0}
                                    className="p-0.5 text-[#94A3B8] hover:text-[#3B82F6] disabled:opacity-30 transition-colors">
                                    <Icon name="ChevronUp" size={14} />
                                </button>
                                <button type="button" onClick={() => moveQuestion(index, 1)} disabled={index === questions.length - 1}
                                    className="p-0.5 text-[#94A3B8] hover:text-[#3B82F6] disabled:opacity-30 transition-colors">
                                    <Icon name="ChevronDown" size={14} />
                                </button>
                            </div>

                            {/* Question text */}
                            <div className="flex-1 space-y-3">
                                <input
                                    type="text"
                                    value={q.question_text}
                                    onChange={(e) => updateQuestion(index, 'question_text', e.target.value)}
                                    placeholder="Enter question text..."
                                    className="w-full px-3 py-2 text-sm border border-[#E2E8F0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#3B82F6]/20 focus:border-[#3B82F6] bg-white"
                                />

                                <div className="flex items-center gap-4 flex-wrap">
                                    {/* Type */}
                                    <div className="flex flex-col gap-1">
                                        <label className="text-[10px] font-bold text-[#94A3B8] uppercase">Input Type</label>
                                        <select
                                            value={q.question_type}
                                            onChange={(e) => {
                                                updateQuestion(index, 'question_type', e.target.value);
                                                if (e.target.value === 'options' && !q.options_json) {
                                                    updateQuestion(index, 'options_json', JSON.stringify(['']));
                                                }
                                            }}
                                            className="px-3 py-1.5 text-xs border border-[#E2E8F0] rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#3B82F6]/20"
                                        >
                                            <option value="open">Open Text</option>
                                            <option value="options">Select from Options (Buttons)</option>
                                        </select>
                                    </div>

                                    {/* Parent Answer (Branching) */}
                                    {index > 0 && (
                                        <div className="flex flex-col gap-1">
                                            <label className="text-[10px] font-bold text-[#94A3B8] uppercase">Show only if...</label>
                                            <select
                                                value={q.parent_answer || ''}
                                                onChange={(e) => updateQuestion(index, 'parent_answer', e.target.value || null)}
                                                className="px-3 py-1.5 text-xs border border-[#E2E8F0] rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#3B82F6]/20 max-w-[200px]"
                                            >
                                                <option value="">Always Show</option>
                                                {previousOptions.map((opt, oi) => (
                                                    <option key={oi} value={opt.option}>
                                                        Matched: "{opt.option}" (from Q: {opt.qText.substring(0, 15)}...)
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                    )}

                                    {/* Mandatory */}
                                    <div className="flex flex-col gap-1 pt-4">
                                        <label className="flex items-center gap-2 cursor-pointer select-none">
                                            <input
                                                type="checkbox"
                                                checked={q.is_mandatory}
                                                onChange={(e) => updateQuestion(index, 'is_mandatory', e.target.checked)}
                                                className="w-4 h-4 rounded border-[#CBD5E1] text-[#3B82F6] focus:ring-[#3B82F6]/20"
                                            />
                                            <span className="text-xs font-medium text-[#475569]">Mandatory</span>
                                        </label>
                                    </div>
                                </div>

                                {/* Options list */}
                                {q.question_type === 'options' && (
                                    <div className="space-y-2 p-3 bg-[#F1F5F9]/50 rounded-lg border border-[#E2E8F0]">
                                        <p className="text-[10px] font-bold text-[#64748B] mb-2 uppercase">Button Options</p>
                                        {getOptions(q.options_json).map((opt, oi) => (
                                            <div key={oi} className="flex items-center gap-2">
                                                <input
                                                    type="text"
                                                    value={opt}
                                                    onChange={(e) => updateOption(index, oi, e.target.value)}
                                                    placeholder={`Enter option label...`}
                                                    className="flex-1 px-3 py-1.5 text-xs border border-[#E2E8F0] rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#3B82F6]/20"
                                                />
                                                <button type="button" onClick={() => removeOption(index, oi)}
                                                    className="p-1.5 text-[#EF4444] hover:bg-[#FEF2F2] rounded-lg transition-colors">
                                                    <Icon name="X" size={14} />
                                                </button>
                                            </div>
                                        ))}
                                        <button type="button" onClick={() => addOption(index)}
                                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#3B82F6] hover:bg-[#EFF6FF] rounded-lg transition-colors mt-1">
                                            <Icon name="Plus" size={14} />
                                            Add Button Option
                                        </button>
                                    </div>
                                )}
                            </div>

                            {/* Delete */}
                            <button type="button" onClick={() => removeQuestion(index)}
                                className="p-1.5 text-[#94A3B8] hover:text-[#EF4444] hover:bg-[#FEF2F2] rounded-lg transition-colors">
                                <Icon name="Trash2" size={16} />
                            </button>
                        </div>
                    </div>
                );
            })}
        </div>
    );
};

export default QuestionBuilder;
