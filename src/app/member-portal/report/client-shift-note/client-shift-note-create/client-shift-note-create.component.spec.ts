import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ClientShiftNoteCreateComponent } from './client-shift-note-create.component';

describe('ClientShiftNoteCreateComponent', () => {
  let component: ClientShiftNoteCreateComponent;
  let fixture: ComponentFixture<ClientShiftNoteCreateComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [ClientShiftNoteCreateComponent]
    });
    fixture = TestBed.createComponent(ClientShiftNoteCreateComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
