import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ClientShiftNoteHistoryComponent } from './client-shift-note-history.component';

describe('ClientShiftNoteHistoryComponent', () => {
  let component: ClientShiftNoteHistoryComponent;
  let fixture: ComponentFixture<ClientShiftNoteHistoryComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [ClientShiftNoteHistoryComponent]
    });
    fixture = TestBed.createComponent(ClientShiftNoteHistoryComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
