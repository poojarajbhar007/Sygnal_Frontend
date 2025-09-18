import { Component, OnInit } from '@angular/core';
import { MatDialogRef } from '@angular/material/dialog';
import { DataStateChangeEvent, GridDataResult, PagerSettings, SelectableSettings } from '@progress/kendo-angular-grid';
import { process, State } from '@progress/kendo-data-query';
import { finalize } from 'rxjs/operators';
import * as _ from 'underscore';
import { DataService } from '../../../../../shared/services/global/data.service';
import { NotificationHandlerService } from '../../../../../shared/services/global/notification.service';
import { PaginationConfigService } from '../../../../../shared/services/global/pagination-config.service';
import { UILoaderService } from '../../../../../shared/services/global/ui-loader.service';
import { Configuration } from '../../../../../shared/utilities/configuration';


@Component({
    selector: 'app-form-refernce-fields-dialog',
    templateUrl: './form-refernce-fields-dialog.component.html',
    styleUrls: ['./form-refernce-fields-dialog.component.scss']
})
export class FormReferenceFieldsDialogComponent implements OnInit {


    public gridData: GridDataResult;
    private model: any[];
    public selectedComponentId: any;
    public selectedFormCategoryId: any;
    public selectedParentFormHeaderId: number = 0;

    public formStatus: any[];

    public selectableSettings: SelectableSettings = {
        checkboxOnly: false,
        mode: 'single',
        drag: false
    };

    // pagination for grid
    public state: State;
    public paginationConfig: PagerSettings;

    constructor(public dialog: MatDialogRef<FormReferenceFieldsDialogComponent>, private _dataService: DataService, private configService: Configuration, private notificationService: NotificationHandlerService, private blockUIService: UILoaderService, public _paginationService: PaginationConfigService) {
        this.paginationConfig = this._paginationService.updatePagination();
        this.state = this._paginationService.state;
    }
    ngOnInit(): void {

        this.formStatus = [{ name: 'Yes', isStatic: true }, { name: 'No', isStatic: false }];

        this.intializeComponents();
        this.getDynamicReferenceValues();
    }

    public dataStateChange(state: DataStateChangeEvent): void {
        this.state = state;
        this.gridData = process(this.model, this.state);
    }

    selectItem(dataItem: any) {

        this.dialog.close(dataItem);
    }

    intializeComponents() {

        this.paginationConfig = this._paginationService.updatePagination();
        this.state = this._paginationService.state;

    }

    getDynamicReferenceValues() {

        this.blockUIService.startBlockUILoader();
        const actionUrl = this.configService.formBuilderComponentController + 'GetDyynamicFieldsByCategory';

        const params = {
            formCategoryId: this.selectedFormCategoryId,
            formComponentTypeId: this.selectedComponentId,
            parentFormHeaderId: this.selectedParentFormHeaderId
        };

        this._dataService.getAllByPost<any>(actionUrl, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data !== null) {
                    if (!data.isError && data.returnObject != null) {
                        this.model = data.returnObject;
                        this.gridData = process(data.returnObject, this.state);
                    }
                }
                else {
                    this.notificationService.error(null);
                }
            }, () => { this.notificationService.error(null); });
    }

}

