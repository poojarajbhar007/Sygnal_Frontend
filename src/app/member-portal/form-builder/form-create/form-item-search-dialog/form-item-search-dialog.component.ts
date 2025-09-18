import { Component, Inject, OnInit } from '@angular/core';
import { MatDialogRef, MAT_DIALOG_DATA} from '@angular/material/dialog';
import { finalize } from 'rxjs/operators';
import { DataService } from '../../../../../shared/services/global/data.service';
import { UILoaderService } from '../../../../../shared/services/global/ui-loader.service';
import { Configuration } from '../../../../../shared/utilities/configuration';
import * as _ from 'underscore';
import { NotificationHandlerService } from '../../../../../shared/services/global/notification.service';
import { DataStateChangeEvent, GridDataResult, PagerSettings } from '@progress/kendo-angular-grid';
import { State, process } from '@progress/kendo-data-query';
import { PaginationConfigService } from '../../../../../shared/services/global/pagination-config.service';
import { UntypedFormGroup } from '@angular/forms';

@Component({
    selector: 'form-item-search-dialog',
    templateUrl: './form-item-search-dialog.component.html'
})
export class FormItemSearchDialogComponent implements OnInit {

    public gridData: GridDataResult;
    public state: State = {
        skip: 0,
        take: 10
    };
    public paginationConfig: PagerSettings;
    public itemList: any[] = [];
    public formBuilderForm: UntypedFormGroup;

    constructor(public dialog: MatDialogRef<FormItemSearchDialogComponent>
        , @Inject(MAT_DIALOG_DATA) public data: any, public dialogRef: MatDialogRef<FormItemSearchDialogComponent>, private _dataService: DataService, private configs: Configuration,
        private blockUIService: UILoaderService, private notificationService: NotificationHandlerService, private paginationService: PaginationConfigService) {
        this.paginationConfig = this.paginationService.updatePagination();
    }

    ngOnInit(): void {
        if (this.data.formBuilderForm)
            this.formBuilderForm = this.data.formBuilderForm;

        this.loadItemDetails();
    }

    loadItemDetails() {
        this.blockUIService.startBlockUILoader();
        const url = this.configs.formBuilderComponentController + 'GetItemList';

        var params: any = {};
        this._dataService.getAllByGet<any>(url, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        //Bind grid data
                        if (!_.isEmpty(data.returnObject)) {
                            this.itemList = data.returnObject;
                            this.getReferencedItems();
                            this.gridData = process(this.itemList, this.state);
                        }
                    }
                    else {
                        this.notificationService.error(data.messages[0].description);
                    }
                }
            },
            error => () => {
                console.log('error');
                this.notificationService.error(null);
            });
    }

    getReferencedItems() {
        if (this.formBuilderForm) {

            _.each(this.formBuilderForm.controls.formHeaderSection['controls'], function (section) {
                if (section.controls.formHeaderSectionComponent && section.controls.formHeaderSectionComponent['controls']) {
                    _.each(section.controls.formHeaderSectionComponent['controls'], function (component) {
                        if (component.controls.formHeaderSectionItemComponentDetails && component.controls.formHeaderSectionItemComponentDetails.controls) {
                            var itemId = component.controls.formHeaderSectionItemComponentDetails.get('itemId').value;
                            
                            var filtereditem = _.filter(this.itemList, function (item) {
                                return item.id === itemId;
                            }, this);
                            if (filtereditem && filtereditem.length > 0) {
                                filtereditem[0].isSelected = true;
                            }
                        }
                    }, this)
                }
            }, this)
        }
    }

    public dataStateChange(state: DataStateChangeEvent): void {
        this.state = state;
        this.gridData = process(this.itemList, this.state);
    }

    public selectItem(data: any) {
        this.dialogRef.close({ event: 'Cancel', data: data });
    }
}
