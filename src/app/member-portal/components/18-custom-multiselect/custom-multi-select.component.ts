import { Component, ContentChild, EventEmitter, Input, OnInit, Output, SimpleChanges, ViewChild } from '@angular/core';
import { UntypedFormControl } from '@angular/forms';
import { MultiSelectComponent } from '@progress/kendo-angular-dropdowns';
import * as _ from 'underscore';

@Component({
  selector: 'custom-multi-select',
  templateUrl: './custom-multi-select.component.html'
})
export class CustomMultiSelectComponent implements OnInit {
  @ViewChild("multiselect", { static: false }) multiselect: MultiSelectComponent;

  @Input() parentFormControl: UntypedFormControl;
  @Input() data: [] = [];
  @Input() textName: string = 'name';
  @Input() valueName: string = 'value';
  @Input() isReadonly: boolean = false;
  @Input() placeHolder: string = 'Search';
  @Output() valueChange = new EventEmitter<number[]>();
  @Input() isEnableSelectAll: boolean = false;
  @Input() isSelectAllManaged: boolean = false;

  public filteredList: [] = [];

  constructor() { }

  ngOnInit(): void {
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes) {
      this.getAllList();
    }
  }

  public removeTagedItem(dataItem: any) {
    const value = this.parentFormControl.value.filter(val => Number(val.value) !== Number(dataItem.value));
    this.valueChange.emit(value);
    if (!this.isReadonly)
      this.parentFormControl.setValue(this.parentFormControl.value.filter(item => item?.[this.valueName] !== dataItem?.[this.valueName]));
  }

  public filterList(searchValue: string): void {
    const rowData = this.data;
    this.filteredList = [];
    if (searchValue != "") {
      _.each(rowData, function (val) {
        const name = val?.[this.textName].toLowerCase();
        if (name.indexOf(searchValue.toLowerCase()) !== -1) {
          this.filteredList.push(val);
        }
      }, this);

    } else {
      this.filteredList = this.data;
    }
  }

  public getAllList(): void {
    this.filteredList = this.data;
  }

  onValueChange(value: number[]): void {
    this.valueChange.emit(value);
  }

  toggleSelection(event): void {
    if (event.target.checked) {
      this.multiselect.reset();
      this.multiselect.value = this.data.slice();
      this.valueChange.emit([-1]);
    }
    else {
      this.multiselect.reset();
      this.valueChange.emit([]);
    }

    if(this.isSelectAllManaged) {
      event.target.checked ? this.valueChange.emit([-1]) : this.valueChange.emit([]); 
    }
    this.parentFormControl.setValue(this.multiselect.value);
    this.getAllList();
  }
}
