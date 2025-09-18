import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ClientAlertDetailDialogComponent } from './client-alert-detail-dialog.component';

describe('ClientAlertDetailDialogComponent', () => {
  let component: ClientAlertDetailDialogComponent;
  let fixture: ComponentFixture<ClientAlertDetailDialogComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ ClientAlertDetailDialogComponent ]
    })
    .compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(ClientAlertDetailDialogComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
