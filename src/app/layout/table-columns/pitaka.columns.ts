import { signal } from '@angular/core';
import { IColumnDef } from '@app/core/interfaces/ui/i-column-def';

/** 키는 IScriptureRow 의 속성 이름과 같아야 한다 (basketLabel 은 화면용 덧붙임) */
export const PITAKA_COLUMNS = signal<IColumnDef[]>([
  { key: 'title', label: '경전', width: 'w-auto', fontName: 'font-sutra', showInTable: true, showInTab: false, tabOrder: 0, position: 'header' },
  { key: 'titleOriginal', label: '원어 제목', width: 'w-auto', fontName: 'font-sanskrit', showInTable: true, showInTab: false, tabOrder: 1, position: 'sub-header', defaultValue: '' },
  { key: 'basketLabel', label: '분류', width: 'w-[90px]', showInTable: true, showInTab: false, tabOrder: 2, position: 'badge' },
  { key: 'createdAt', label: '등록일', width: 'w-[120px]', pipe: 'date', showInTable: true, showInTab: false, tabOrder: 3, position: 'badge' },
  { key: 'attribution', label: '전통적 귀속', showInTable: false, showInTab: true, tabOrder: 10, position: 'footer' },
]);
