import { Component, EventEmitter, Inject, OnInit } from '@angular/core';
import { MatDialogRef, MAT_DIALOG_DATA} from '@angular/material/dialog';
import { DataStateChangeEvent, GridDataResult, PagerSettings } from '@progress/kendo-angular-grid';
import { State, process } from '@progress/kendo-data-query';
import { finalize } from 'rxjs/operators';
import { DataService } from '../../../../../../../shared/services/global/data.service';
import { FormHandlerService } from '../../../../../../../shared/services/global/form-handler.service';
import { NotificationHandlerService } from '../../../../../../../shared/services/global/notification.service';
import { PaginationConfigService } from '../../../../../../../shared/services/global/pagination-config.service';
import { UILoaderService } from '../../../../../../../shared/services/global/ui-loader.service';
import { Configuration } from '../../../../../../../shared/utilities/configuration';
import { ActivatedRoute } from '@angular/router';


@Component({
    selector: 'app-shift-htmlform-dialog',
    templateUrl: './shift-htmlform-dialog.component.html',
})

export class ShifHtmlFormDialogComponent implements OnInit {

    public clients = [];

    public isAllChecked = false;

    public gridData: GridDataResult;
    public state: State = { skip: 0, take: 10 };
    public paginationConfig: PagerSettings;
    public filteredSubsidiaryList: any;
    public htmlString: any;

    onAdd = new EventEmitter();

    constructor(public dialogRef: MatDialogRef<ShifHtmlFormDialogComponent>
        , @Inject(MAT_DIALOG_DATA) public data: any
        , private paginationService: PaginationConfigService) {
        this.paginationConfig = this.paginationService.updatePagination();
      
    }

    ngOnInit(): void { 
        this.getHtml();
    }


    getHtml() {
        this.htmlString = this.data;
    }
   

    closeDialog() { this.dialogRef.close(); }
}