import { Component, Input, OnInit, SimpleChanges } from '@angular/core';
import { UntypedFormBuilder, UntypedFormGroup } from '@angular/forms';
import { ComponentBase } from '../common/component-base.component';
import * as _ from 'underscore';
import { State } from '@progress/kendo-data-query';
import { DataStateChangeEvent, PagerSettings } from '@progress/kendo-angular-grid';
import { PaginationConfigService } from '../../../../shared/services/global/pagination-config.service';
import { Configuration } from '../../../../shared/utilities/configuration';
import { DateAdapter } from '@angular/material/core';
import { DateFormat } from '../../../../shared/constants/constant';

@Component({
    selector: 'item-directive',
    templateUrl: './item.component.html',
    styleUrls: ['./item.component.scss']
})

export class ItemComponent extends ComponentBase implements OnInit  {

    @Input() component: UntypedFormGroup;
    @Input() inputParams: any;
    @Input() isClientForm: boolean = false;
    public referencedItemDetails: any;

    private controllerName: string;
    //grid pagination
    public state: State;
    public paginationConfig: PagerSettings;
    public secondaryDetails: any[];
    public isCustomFieldsNotRequired: boolean = false;
    public isSecondariesNotRequired: boolean = false;
    public isUploadEvidenceNotRequired: boolean = false;
    private languageFile: any;
    public itemSelectedLabel: string;
    public itemSelectionLabel: string;
    public isViewMode: boolean = false;

    constructor(public fb: UntypedFormBuilder, public _paginationService: PaginationConfigService, private configs: Configuration, private dateAdapter: DateAdapter<Date>) {
        super(fb)
        this.paginationConfig = this._paginationService.updatePagination();
        this.state = this._paginationService.state;
        this.languageFile = configs.languageFileObject;
        this.itemSelectedLabel = this.languageFile.default.App.Dashboard.DynamicFormBuilder.Components.Items.ItemSelectedLabel;
        this.itemSelectionLabel = this.languageFile.default.App.Dashboard.DynamicFormBuilder.Components.Items.ItemSectionLabel;
        this.dateAdapter.setLocale(DateFormat);
    }

    ngOnInit(): void {
        this.load();
        if (this.inputParams && this.inputParams['isViewMode'])
            this.isViewMode = this.inputParams['isViewMode'];
    }

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['inputParams']) {
            this.changeViewModeStatus();
        }
    }

    changeViewModeStatus() {
        if (this.inputParams && this.inputParams['isViewMode'])
            this.isViewMode = true;
        else
            this.isViewMode = false;
        
    }

    load() {

        this.controllerName = this.component.get('formHeaderSectionComponentId').value;

        if (this.component['controls'].formHeaderAnswerItemDetails && this.component['controls'].formHeaderAnswerItemDetails['controls'] && this.component['controls'].formHeaderAnswerItemDetails['controls'].length > 0) {
            this.isCustomFieldsNotRequired = Boolean(this.component['controls'].formHeaderAnswerItemDetails['controls'][0].get('customFieldsNotRequired')?.value);
            this.isSecondariesNotRequired = Boolean(this.component['controls'].formHeaderAnswerItemDetails['controls'][0].get('secondariesNotRequired')?.value);
            this.isUploadEvidenceNotRequired = Boolean(this.component['controls'].formHeaderAnswerItemDetails['controls'][0].get('uploadEvidenceNotRequired')?.value);

            if (this.isUploadEvidenceNotRequired)
                this.addBranchingControllers(this.component);
        }
    }

    public dataStateChange(state: DataStateChangeEvent): void {
        this.state = state;
    }

    selectItem(dataItem: any, isTertiary: boolean) {
        if (isTertiary) {
            if (this.component['controls'].formHeaderAnswerItemSecondaryDetails && this.component['controls'].formHeaderAnswerItemSecondaryDetails['controls'] && this.component['controls'].formHeaderAnswerItemSecondaryDetails['controls'].length > 0) {
                for (let secondary of this.component['controls'].formHeaderAnswerItemSecondaryDetails['controls']) {
                    if (secondary.controls.tertiaries && secondary.controls.tertiaries.controls && secondary.controls.tertiaries.controls.length > 0) {
                        for (let tertiary of secondary.controls.tertiaries.controls) {
                            if (tertiary.controls.id.value == dataItem.controls.id.value) {
                                secondary.get('isSelected').patchValue(true);
                            }

                        }
                    }
                }
            }
        }
        else {
            var tertiaries = dataItem.get('tertiaries');
            if (tertiaries && tertiaries.controls) {
                for (let tertiary of tertiaries.controls) {
                    tertiary.get('isSelected').patchValue(!dataItem.controls.isSelected.value);
                }
            }
        }        
        dataItem.get('isSelected').patchValue(!dataItem.controls.isSelected.value);
    }
}