import { Component, OnInit } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { ActivatedRoute, Router } from '@angular/router';
import { finalize } from 'rxjs/operators';
import { ConfirmationDialogComponent } from 'src/shared/components/confirmation-dialog/confirmation-dialog.component';
import { DataService } from 'src/shared/services/global/data.service';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { Configuration } from 'src/shared/utilities/configuration';
import { Location } from '@angular/common';
import { DomSanitizer, SafeUrl } from '@angular/platform-browser';
import moment from 'moment';

@Component({
  selector: 'app-expenses-approval-detail',
  templateUrl: './expenses-approval-detail.component.html',
  styleUrls: ['./expenses-approval-detail.component.scss']
})

export class ExpensesApprovalDetailComponent implements OnInit {

  public clientExpenseId: number = 0;
  public clientId: number = 0;
  public clientExpenseDetailView: any = {};
  public currentFileUrl: string = '';
  private languageFileObject: any;
  public isViewMore: boolean = true;
  public isShowViewMore: boolean = false;
  public isUsedViewMore: boolean = false;

  safeUrl: SafeUrl;

  constructor(private route: ActivatedRoute, private router: Router, private _dataService: DataService,
    private configService: Configuration,
    private notificationService: NotificationHandlerService,
    private blockUIService: UILoaderService,
    private dialogComponent: MatDialog,
    private location: Location,
    private sanitizer: DomSanitizer) {
    this.languageFileObject = this.configService.languageFileObject;
  }

  ngOnInit(): void {
    this.route.params.subscribe(params => {
      this.clientExpenseId = params['id'];
      this.getClientExpenseDetails();
    })
  }

  getClientExpenseDetails() {
    this.blockUIService.startBlockUILoader();

    const actionUrl = this.configService.clientExpensesController + this.configService.getClientExpenseDetailView;
    const params: any = {
      "clientExpenseId": this.clientExpenseId,
    };
    this._dataService.getAllByGet<any>(actionUrl, params)
      .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
      .subscribe(data => {
        if (data != null) {
          if (!data.isError) {
            this.clientExpenseDetailView = data.returnObject;
            this.clientId = data.returnObject.clientId;
            if (this.clientExpenseDetailView.dateOfExpense) {
              this.clientExpenseDetailView.dateOfExpense = new Date(this.clientExpenseDetailView.dateOfExpense);
            }
          }
        }
        else {
          this.notificationService.error(null);
        }
      },
        error => {
          this.notificationService.error(null);
        });
  }

  isStatusChangeValid(status: number) {

    if (!this.clientExpenseDetailView.status)
      return false;
    if (status == 35 && this.clientExpenseDetailView && (this.clientExpenseDetailView.status != 'Approved') && (this.clientExpenseDetailView.status != 'Paid') && (this.clientExpenseDetailView.status != 'Rejected') && (this.clientExpenseDetailView.status != 'Deleted')) {
      return true;
    }
    if (status == 36 && this.clientExpenseDetailView && (this.clientExpenseDetailView.status != 'Approved') && (this.clientExpenseDetailView.status != 'Paid') && (this.clientExpenseDetailView.status != 'Rejected') && (this.clientExpenseDetailView.status != 'Deleted')) {
      return true;
    }
    if (status == 37 && this.clientExpenseDetailView && (this.clientExpenseDetailView.status == 'Approved') && (this.clientExpenseDetailView.status != 'Deleted')) {
      return true;
    }
    return false;
  }

  viewPreview(documentUrl) {

    this.currentFileUrl = documentUrl;
    if(this.isPdf()){
      if(this.safeUrl != this.sanitizer.bypassSecurityTrustResourceUrl(this.currentFileUrl))
        this.safeUrl = this.sanitizer.bypassSecurityTrustResourceUrl(this.currentFileUrl);
    }
  }

  isPdf() {
    if (this.currentFileUrl.endsWith('.pdf')) {
      return true;
    }
    else
      return false;
  }

  isImage() {
    if (this.currentFileUrl.endsWith('.jpg') || this.currentFileUrl.endsWith('.jpeg') || this.currentFileUrl.endsWith('.png'))
      return true;
    else
      return false;
  }

  calculateInvoiceSum() {

    let sum = 0;
    if (this.clientExpenseDetailView.expenseItemDetails) {
      sum = this.clientExpenseDetailView.expenseItemDetails.reduce((accumulator, object) => {
        return accumulator + object.amount;
      }, 0);
    }

    return sum;
  }

  onExpenseStatusUpdate(statusId: number) {

    let confirmationMessage: string;
    if (statusId == 35)
      confirmationMessage = this.languageFileObject.default.App.Dashboard.ClientManage.ExpensePane.ApproveConfirmation;
    else if (statusId == 36)
      confirmationMessage = this.languageFileObject.default.App.Dashboard.ClientManage.ExpensePane.RejectConfirmation;
    else if (statusId == 37)
      confirmationMessage = this.languageFileObject.default.App.Dashboard.ClientManage.ExpensePane.PayConfirmation;

    const modelObject = {
      message: confirmationMessage,
      buttonOne: this.languageFileObject.default.Shared.CommonFormFields.Yes,
      buttonTwo: this.languageFileObject.default.Shared.CommonFormFields.No
    }
    const dialogRef = this.dialogComponent.open(ConfirmationDialogComponent, { data: modelObject, disableClose: true, width: "330px", panelClass: "hcc-cd" });
    dialogRef.afterClosed().toPromise().then((res) => { if (res) { this.updateClientExpenseStatus(statusId); } });

  }

  updateClientExpenseStatus(statusId) {
    let successMsg = '';
    if(statusId === 35) {
      successMsg = this.languageFileObject.default.App.Dashboard.DynamicFormBuilder.Landing.SuccessfullyApproved;
    } else if(statusId === 36) {
      successMsg = this.languageFileObject.default.App.Dashboard.DynamicFormBuilder.Landing.SuccessfullyRejected;
    } else if(statusId === 37) {
      successMsg = this.languageFileObject.default.App.Dashboard.DynamicFormBuilder.Landing.SuccessfullyPaid;
    }
    this.blockUIService.startBlockUILoader();

    const actionUrl = this.configService.clientExpensesController + this.configService.updateClientExpenseStatus;
    const params: any = {
      "clientExpenseIdList": [this.clientExpenseDetailView.id],
      "statusToBeUpdated": statusId, //35 - Approved , 36 - Rejected, 37 - Paid
      "userLocalDateTime": moment().utcOffset(0, true).format()
    };
    this._dataService.delete<any>(actionUrl, params)
      .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
      .subscribe(data => {
        if (data != null) {
          if (!data.isError) {
            this.getClientExpenseDetails();
            this.notificationService.sucess({ customDisplayMsg: successMsg, title: '' });
          }
        }
        else {
          this.notificationService.error(null);
        }
      },
        error => {
          this.notificationService.error(null);
        });
  }

  navigateToPreviousStage() {

    this.location.back();
  }

  viewMore(payeeNameElement: HTMLElement){
    if(payeeNameElement.scrollWidth > payeeNameElement.clientWidth || this.isUsedViewMore == true)
      this.isShowViewMore = true;
    else 
      this.isShowViewMore = false;
    if (this.isViewMore){
      return {'white-space': 'nowrap', 'overflow': 'hidden', 'text-overflow': 'ellipsis'}
    }
  }
  toggleViewMore() {
    this.isUsedViewMore = true;
    this.isViewMore = !this.isViewMore;
  }
}
